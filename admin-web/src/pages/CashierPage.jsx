import React, { useState, useEffect } from 'react';
import apiClient from '../services/apiClient';
import { toast } from 'react-toastify';
import { useSocket } from '../hooks/useSocket';

import CashierBillModal from '../components/cashier/CashierBillModal';

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
};

const CashierPage = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState('waiting');
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printSessionData, setPrintSessionData] = useState(null);
  const [printType, setPrintType] = useState('confirmation');

  async function fetchCashierData(mode) {
    setLoading(true);
    try {
      const url = mode === 'paid' ? '/payments/history' : '/payments/waiting';
      const res = await apiClient.get(url);
      setSessions(res);
    } catch (e) {
      toast.error('Lỗi khi tải danh sách thu ngân');
    } finally {
      setLoading(false);
    }
  }

  useSocket({
    payment_request: () => fetchCashierData(filterMode),
    payment_completed: () => fetchCashierData(filterMode)
  });

  useEffect(() => {
    fetchCashierData(filterMode);
  }, [filterMode]);

  const handleConfirmCash = async (orderId, total, tableId, tableKey) => {
    if (!orderId) {
      toast.warning('Không tìm thấy order đại diện cho phiên này');
      return;
    }

    if (!window.confirm(`Xác nhận thanh toán tiền mặt cho Bàn ${tableId}?\nTổng tiền: ${formatCurrency(total)}`)) {
      return;
    }

    try {
      await apiClient.post('/payments/cash', {
        order_id: orderId,
        table_id: tableId,
        table_key: tableKey || ''
      });
      toast.success(`Đã thanh toán thành công Bàn ${tableId}`);
      fetchCashierData(filterMode);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Có lỗi xảy ra khi xác nhận thanh toán');
    }
  };

  const handlePrint = (session, pType) => {
    setPrintSessionData(session);
    setPrintType(pType);
    setPrintModalOpen(true);
  };

  return (
    <div className="page" style={{ display: 'block', opacity: 1 }}>
      <h2>Thu ngân</h2>

      <div className="action-bar" style={{ justifyContent: 'flex-start' }}>
        <div className="filter">
          <select value={filterMode} onChange={(e) => setFilterMode(e.target.value)}>
            <option value="waiting">Đang chờ thanh toán</option>
            <option value="paid">Đã thanh toán</option>
          </select>
        </div>
        <button className="btn secondary" onClick={() => fetchCashierData(filterMode)} disabled={loading} style={{ marginLeft: '10px' }}>
          <i className="fas fa-sync-alt"></i> Làm mới
        </button>
      </div>

      <table className="data-table">
        <thead>
          <tr>
            <th>Số bill</th>
            <th>Bàn</th>
            <th>Tổng tiền</th>
            <th>Thời gian</th>
            <th>Trạng thái</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan="6" className="text-center">Đang tải dữ liệu thu ngân...</td></tr>
          ) : sessions.length === 0 ? (
            <tr><td colSpan="6" className="text-center">Chưa có giao dịch nào</td></tr>
          ) : (
            sessions.map((session, index) => {
              const isPaid = filterMode === 'paid' || session.paid;
              const hasOrderId = !!session.order_id;
              const totalAmount = isPaid ? session.amount : session.total;
              const requestTime = isPaid ? session.paid_at : session.request_time;
              const timeString = requestTime ? new Date(requestTime).toLocaleString('vi-VN') : '—';
              const billCount = session.order_count || 1;
              const billInfo = billCount > 1 ? `${billCount} đơn (Session)` : '1 đơn';

              return (
                <tr key={`${session.order_id || 'session'}-${index}`}>
                  <td>{billInfo}</td>
                  <td>Bàn {session.table_id ?? session.table ?? '?'}</td>
                  <td>{formatCurrency(totalAmount)}</td>
                  <td>{timeString}</td>
                  <td>
                    <span className={`cashier-status ${isPaid ? 'paid' : 'waiting'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <i className={`fas ${isPaid ? 'fa-check-circle' : 'fa-hourglass-half'}`}></i>
                      {isPaid ? 'Đã thanh toán' : 'Chờ xử lý'}
                    </span>
                  </td>
                  <td className="cashier-actions" style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                    <button
                      className="btn small secondary"
                      disabled={!hasOrderId}
                      title={!hasOrderId ? 'Không tìm thấy hóa đơn' : 'Phiếu xác nhận'}
                      onClick={() => handlePrint(session, 'confirmation')}
                    >
                      <i className="fas fa-receipt"></i> Xác nhận
                    </button>

                    <button
                      className={`btn small success ${!isPaid ? 'disabled' : ''}`}
                      disabled={!hasOrderId || !isPaid}
                      title={!isPaid ? 'Cần thanh toán trước' : 'Bill thanh toán'}
                      onClick={() => handlePrint(session, 'receipt')}
                    >
                      <i className="fas fa-file-invoice-dollar"></i> Xuất Bill
                    </button>

                    {!isPaid ? (
                      <button
                        className="btn small primary"
                        onClick={() => handleConfirmCash(session.order_id, totalAmount, session.table_id, session.table_key)}
                      >
                        <i className="fas fa-money-check-dollar"></i> Nhận tiền
                      </button>
                    ) : (
                      <span style={{ fontSize: '13px', color: '#27ae60', fontWeight: 'bold', display: 'flex', alignItems: 'center' }}>
                        <i className="fas fa-check"></i> Xong
                      </span>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      <CashierBillModal
        isOpen={printModalOpen}
        onClose={() => setPrintModalOpen(false)}
        sessionData={printSessionData}
        type={printType}
      />
    </div>
  );
};

export default CashierPage;
