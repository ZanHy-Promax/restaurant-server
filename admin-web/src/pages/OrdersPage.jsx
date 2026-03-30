import React, { useState, useEffect, useMemo } from 'react';
import apiClient from '../services/apiClient';
import { toast } from 'react-toastify';
import { useSocket } from '../hooks/useSocket';

import OrderDetailModal from '../components/orders/OrderDetailModal';
import PrintPreviewModal from '../components/orders/PrintPreviewModal';

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
};

const normalizeAccentChars = (str = '') => {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').trim().toLowerCase();
};

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [fromDate, setFromDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [toDate, setToDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Modals
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  async function fetchOrders() {
    setLoading(true);
    try {
      // Gọi API lấy toàn bộ order hoặc có query lọc. 
      // API hiện tại hỗ trợ from_date, to_date, status. 
      // Ở đây ta có thể fetch và pass query params nếu muốn, hoặc fetch raw rồi filter mảng.
      // JS module cũ gọi `fetch(url)` với querystring. Ta làm tương tự:
      let url = '/orders';
      const params = new URLSearchParams();
      if (fromDate && toDate) {
        params.append('from_date', fromDate);
        params.append('to_date', toDate);
      }
      if (statusFilter !== 'all') {
        params.append('status', statusFilter);
      }
      
      const res = await apiClient.get(`${url}?${params.toString()}`);
      setOrders(res);
    } catch (e) {
      toast.error('Lỗi khi tải dữ liệu đơn hàng!');
    } finally {
      setLoading(false);
    }
  }

  useSocket({
    'order_status_updated': fetchOrders,
    'new_order': fetchOrders
  });

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleFetchOnFilter = () => {
    if (!fromDate || !toDate) {
      return toast.warning('Vui lòng chọn ngày bắt đầu và ngày kết thúc');
    }
    fetchOrders();
  };

  const handleViewOrder = async (orderId) => {
    try {
      const order = await apiClient.get(`/orders/${orderId}`);
      setSelectedOrder(order);
      setDetailModalOpen(true);
    } catch (e) {
      toast.error('Không thể lấy chi tiết đơn hàng');
    }
  };

  const handlePrintOrder = async (orderId) => {
    try {
      const order = await apiClient.get(`/orders/${orderId}`);
      setSelectedOrder(order);
      setDetailModalOpen(false);
      setPrintModalOpen(true);
    } catch (e) {
      toast.error('Không thể lấy chi tiết in đơn hàng');
    }
  };

  const handleSendToKitchen = async (orderId) => {
    if (window.confirm('Gửi đơn hàng này xuống bếp chế biến?')) {
      try {
        await apiClient.post(`/orders/${orderId}/confirm`);
        toast.success('Đã gửi đơn xuống bếp');
        fetchOrders();
      } catch (error) {
        toast.error(error.response?.data?.message || 'Lỗi khi gửi bếp');
      }
    }
  };

  const handleCompletePayment = async (orderId, tableId, tableKey) => {
    if (window.confirm(`Xác nhận khách đã thanh toán toàn bộ phiên của bàn ${tableId}? Thao tác sẽ tự động khóa QR và đặt bàn về trạng thái trống.`)) {
      try {
        const payload = {
          table_id: tableId,
          table_key: tableKey ? decodeURIComponent(tableKey) : ''
        };
        if (orderId) {
          payload.order_ids = [orderId];
        }

        const res = await apiClient.post('/orders/payments/complete', payload);
        toast.success(`Đã xác nhận thanh toán cho bàn ${tableId}. Đóng ${res.order_ids?.length || 1} đơn.`);
        fetchOrders();
      } catch (error) {
        toast.error(error.response?.data?.message || 'Thu tiền thất bại');
      }
    }
  };

  return (
    <div className="page" style={{ display: 'block', opacity: 1 }}>
      <h2>Quản lý đơn hàng</h2>
      
      <div className="action-bar">
        <div className="filter">
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="all">Tất cả trạng thái</option>
            <option value="Chờ xác nhận">Chờ xác nhận</option>
            <option value="Đang phục vụ">Đang phục vụ</option>
            <option value="Đang chế biến">Đang chế biến</option>
            <option value="Yêu cầu thanh toán">Yêu cầu thanh toán</option>
            <option value="Đã thanh toán">Đã thanh toán</option>
          </select>
        </div>
        <div className="date-filter">
          <label>Từ: 
            <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} />
          </label>
          <label>Đến: 
            <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} />
          </label>
          <button className="btn secondary" onClick={handleFetchOnFilter}>Áp dụng</button>
        </div>
      </div>

      <table className="data-table">
        <thead>
          <tr>
            <th>Mã đơn</th>
            <th>Bàn</th>
            <th>Thời gian</th>
            <th>Tổng tiền</th>
            <th>Trạng thái</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan="6" className="text-center">Đang tải dữ liệu...</td></tr>
          ) : orders.length === 0 ? (
            <tr><td colSpan="6" className="text-center">Không có đơn hàng nào</td></tr>
          ) : (
            orders.map(order => {
              const statusText = order.status || 'Chưa xác định';
              const paymentStatus = order.payment_status || 'unpaid';
              const statusKey = normalizeAccentChars(statusText);
              
              const canConfirmPayment = statusText === 'Yêu cầu thanh toán' || paymentStatus === 'pending';
              const canSendKitchen = statusKey === 'cho xac nhan';
              const statusClass = statusText === 'Đã thanh toán' ? 'completed' : 'pending';

              return (
                <tr key={order.id}>
                  <td>{order.id}</td>
                  <td>{order.table_name || `Bàn ${order.table_id}`}</td>
                  <td>{order.order_time ? new Date(order.order_time).toLocaleString('vi-VN') : 'N/A'}</td>
                  <td>{formatCurrency(order.total)}</td>
                  <td><span className={`status ${statusClass}`}>{statusText}</span></td>
                  <td>
                    <button className="btn small view-order-btn" onClick={() => handleViewOrder(order.id)}>
                      <i className="fas fa-eye"></i>
                    </button>
                    <button className="btn small primary print-order-btn" onClick={() => handlePrintOrder(order.id)} style={{ marginLeft: '5px' }}>
                      <i className="fas fa-print"></i>
                    </button>
                    {canSendKitchen && (
                      <button 
                        className="btn small primary send-kitchen-btn" 
                        title="Gửi bếp" 
                        onClick={() => handleSendToKitchen(order.id)}
                        style={{ marginLeft: '5px' }}
                      >
                        <i className="fas fa-paper-plane"></i>
                      </button>
                    )}
                    {canConfirmPayment && (
                      <button 
                        className="btn small success complete-order-btn" 
                        title="Xác nhận thanh toán bàn"
                        onClick={() => handleCompletePayment(order.id, order.table_id, order.table_key)}
                        style={{ marginLeft: '5px' }}
                      >
                        <i className="fas fa-money-check-alt"></i>
                      </button>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {/* Modals */}
      <OrderDetailModal 
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        order={selectedOrder}
        onPrint={(ord) => {
          setSelectedOrder(ord);
          setDetailModalOpen(false);
          setPrintModalOpen(true);
        }}
      />

      <PrintPreviewModal 
        isOpen={printModalOpen}
        onClose={() => setPrintModalOpen(false)}
        order={selectedOrder}
      />
    </div>
  );
};

export default OrdersPage;
