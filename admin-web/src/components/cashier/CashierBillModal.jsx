import React, { useRef, useState, useEffect } from 'react';
import apiClient from '../../services/apiClient';
import { toast } from 'react-toastify';

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
};

const CashierBillModal = ({ isOpen, onClose, sessionData, type = 'confirmation' }) => {
  const contentRef = useRef(null);
  const [billData, setBillData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && sessionData) {
      loadBillData();
    } else {
      setBillData(null);
    }
  }, [isOpen, sessionData]);

  const loadBillData = async () => {
    setLoading(true);
    try {
      const { order_id, table_id, table_key, order_count, total } = sessionData;

      let actualTableId = table_id;
      let actualTableKey = table_key;
      let firstOrder = null;

      if (order_id) {
        firstOrder = await apiClient.get(`/orders/${order_id}`);
        actualTableId = table_id || firstOrder.table_id;
        actualTableKey = table_key || firstOrder.table_key;
      }

      const allOrders = [];
      const allItems = [];
      let sessionTotal = 0;

      if (actualTableId && actualTableKey) {
        const allOrdersFromAPI = await apiClient.get('/orders');
        const filteredOrders = allOrdersFromAPI.filter((o) =>
          Number(o.table_id) === Number(actualTableId) &&
          String(o.table_key || '').trim() === String(actualTableKey || '').trim()
        );

        const sortedOrders = filteredOrders.sort((a, b) => new Date(a.order_time || 0) - new Date(b.order_time || 0));

        for (const order of sortedOrders) {
          try {
            const orderDetail = await apiClient.get(`/orders/${order.id}`);
            allOrders.push(orderDetail);
            const items = orderDetail.items || orderDetail.details || [];
            if (items.length > 0) {
              allItems.push(...items.map((item) => ({ ...item, order_time: orderDetail.order_time })));
            }
            sessionTotal += parseFloat(orderDetail.total || 0);
          } catch (e) {
            console.error(`Error fetching detail for order ${order.id}`);
          }
        }
      }

      if (allOrders.length === 0 && firstOrder) {
        allOrders.push(firstOrder);
        const items = firstOrder.items || firstOrder.details || [];
        if (items.length > 0) allItems.push(...items);
        sessionTotal = parseFloat(firstOrder.total || 0);
      }

      const finalTotal = total || sessionTotal;

      setBillData({
        id: order_count > 1 ? `Session (${order_count} đơn)` : (allOrders[0]?.id || 'N/A'),
        table_id: actualTableId,
        table_name: allOrders[0]?.table_name || `Bàn ${actualTableId}`,
        order_time: allOrders[0]?.order_time,
        total: finalTotal,
        items: allItems,
        order_count,
        orders: allOrders
      });
    } catch (e) {
      toast.error('Không thể lấy dữ liệu in hóa đơn');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !sessionData) return null;

  const handlePrint = () => {
    if (!billData) return;

    const printContent = contentRef.current.innerHTML;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
          <title>Biên lai #${billData.id}</title>
          <style>
              body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
              .print-header { text-align: center; margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px dashed #ddd; }
              .print-header h1 { font-size: 24px; margin-bottom: 5px; }
              .print-header p { color: #666; margin: 5px 0; }
              .print-info { margin-bottom: 20px; font-size: 14px; }
              .print-info-row { display: flex; margin-bottom: 5px; }
              .print-info-label { font-weight: bold; width: 150px; }
              .print-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px; }
              .print-table th, .print-table td { padding: 8px 0; border-bottom: 1px dashed #ddd; text-align: left; }
              .print-total { text-align: right; font-weight: bold; font-size: 18px; margin-top: 10px; padding-top: 10px; border-top: 2px solid #000; }
              .print-footer { text-align: center; margin-top: 30px; font-size: 14px; color: #666; }
          </style>
      </head>
      <body>
          ${printContent}
      </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.print();
    };
  };

  const isConfirmation = type === 'confirmation';
  const title = isConfirmation ? 'PHIẾU XÁC NHẬN MÓN' : 'HÓA ĐƠN ĐÃ THANH TOÁN';
  const statusText = isConfirmation ? 'Chưa thanh toán' : 'Đã thanh toán';
  const noteText = isConfirmation
    ? 'Phiếu xác nhận để khách kiểm tra món trước khi thanh toán.'
    : 'Hóa đơn đã thanh toán đầy đủ.';
  const now = new Date();

  return (
    <div className="modal" style={{ display: 'flex' }} onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px', width: '90%' }}>
        <span className="close-btn" onClick={onClose}>&times;</span>
        <h2>Xem trước khi in: {isConfirmation ? 'Phiếu xác nhận' : 'Biên lai'}</h2>

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center' }}>Đang tổng hợp dữ liệu hóa đơn...</div>
        ) : billData ? (
          <div className="print-preview" ref={contentRef} style={{ background: '#fff', padding: '20px', border: '1px solid #ddd', maxHeight: '500px', overflowY: 'auto' }}>
            <div className="print-header" style={{ textAlign: 'center', marginBottom: '20px', paddingBottom: '20px', borderBottom: '1px dashed #ddd' }}>
              <h1 style={{ fontSize: '22px', margin: '0 0 5px 0' }}>{title}</h1>
              <p style={{ margin: '3px 0', fontSize: '14px' }}>Aurora Restaurant</p>
              <p style={{ margin: '3px 0', fontSize: '14px' }}>Địa chỉ: 123 Đường ABC, Quận XYZ</p>
            </div>

            <div style={{ marginBottom: '15px', padding: '10px', background: isConfirmation ? '#fff3cd' : '#d4edda', color: isConfirmation ? '#856404' : '#155724', borderRadius: '4px', textAlign: 'center', fontWeight: 'bold' }}>
              {statusText}
            </div>

            <div className="print-info" style={{ marginBottom: '20px', fontSize: '14px' }}>
              <div style={{ display: 'flex', marginBottom: '5px' }}>
                <strong style={{ width: '130px' }}>{billData.order_count > 1 ? 'Phiên thanh toán:' : 'Mã hóa đơn:'}</strong> {billData.id}
              </div>
              <div style={{ display: 'flex', marginBottom: '5px' }}>
                <strong style={{ width: '130px' }}>Bàn:</strong> {billData.table_name}
              </div>
              <div style={{ display: 'flex', marginBottom: '5px' }}>
                <strong style={{ width: '130px' }}>Giờ in:</strong> {now.toLocaleString('vi-VN')}
              </div>
            </div>

            <table className="print-table" style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '10px', fontSize: '14px' }}>
              <thead>
                <tr>
                  <th style={{ padding: '8px 0', borderBottom: '1px dashed #ddd', textAlign: 'left' }}>Món</th>
                  <th style={{ padding: '8px 0', borderBottom: '1px dashed #ddd', textAlign: 'center' }}>SL</th>
                  <th style={{ padding: '8px 0', borderBottom: '1px dashed #ddd', textAlign: 'right' }}>Giá</th>
                  <th style={{ padding: '8px 0', borderBottom: '1px dashed #ddd', textAlign: 'right' }}>Tổng</th>
                </tr>
              </thead>
              <tbody>
                {billData.items.length === 0 ? (
                  <tr><td colSpan="4" style={{ textAlign: 'center', padding: '10px 0' }}>Không có món ăn</td></tr>
                ) : (
                  billData.items.map((item, idx) => (
                    <tr key={idx}>
                      <td style={{ padding: '8px 0', borderBottom: '1px dashed #eee' }}>{item.food_name || item.name || 'N/A'}</td>
                      <td style={{ padding: '8px 0', borderBottom: '1px dashed #eee', textAlign: 'center' }}>{item.quantity}</td>
                      <td style={{ padding: '8px 0', borderBottom: '1px dashed #eee', textAlign: 'right' }}>{formatCurrency(item.price)}</td>
                      <td style={{ padding: '8px 0', borderBottom: '1px dashed #eee', textAlign: 'right' }}>{formatCurrency((item.price || 0) * (item.quantity || 1))}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className="print-total" style={{ textAlign: 'right', fontWeight: 'bold', fontSize: '18px', paddingTop: '10px', borderTop: '2px solid #333' }}>
              Tổng cộng: <span style={{ color: '#e74c3c' }}>{formatCurrency(billData.total)}</span>
            </div>

            <div style={{ marginTop: '20px', fontSize: '13px', textAlign: 'center', color: '#666' }}>
              <p style={{ fontStyle: 'italic', marginBottom: '10px' }}>{noteText}</p>
              <p>Cảm ơn quý khách và hẹn gặp lại!</p>
            </div>
          </div>
        ) : null}

        <div className="form-actions" style={{ marginTop: '20px', justifyContent: 'flex-end' }}>
          <button className="btn secondary" onClick={onClose}>Đóng</button>
          <button className="btn primary" onClick={handlePrint} disabled={loading || !billData}>
            <i className="fas fa-print"></i> Xác nhận In
          </button>
        </div>
      </div>
    </div>
  );
};

export default CashierBillModal;
