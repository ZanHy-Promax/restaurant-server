import React, { useRef } from 'react';

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
};

const PrintPreviewModal = ({ isOpen, onClose, order }) => {
  const contentRef = useRef(null);

  if (!isOpen || !order) return null;

  const handlePrint = () => {
    const printContent = contentRef.current.innerHTML;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
          <title>Hóa đơn #${order.id}</title>
          <style>
              body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
              .print-header { text-align: center; margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px solid #ddd; }
              .print-header h1 { font-size: 24px; margin-bottom: 5px; }
              .print-header p { color: #666; margin: 5px 0; }
              .print-info { margin-bottom: 20px; }
              .print-info-row { display: flex; margin-bottom: 5px; }
              .print-info-label { font-weight: bold; width: 120px; }
              .print-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
              .print-table th, .print-table td { padding: 8px; text-align: left; border-bottom: 1px solid #ddd; }
              .print-table th { background-color: #f4f4f4; }
              .print-total { text-align: right; font-weight: bold; font-size: 18px; margin-top: 20px; padding-top: 10px; border-top: 1px solid #ddd; }
              .print-footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; }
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

  const now = new Date();
  const printDate = now.toLocaleDateString('vi-VN');
  const printTime = now.toLocaleTimeString('vi-VN');
  const items = order.items || order.details || [];

  return (
    <div className="modal" style={{ display: 'flex' }} onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <span className="close-btn" onClick={onClose}>&times;</span>
        <h2>Xem trước khi in</h2>

        <div className="print-preview" ref={contentRef} style={{ background: '#f9f9f9', padding: '20px', border: '1px solid #ddd', maxHeight: '400px', overflowY: 'auto' }}>
          <div className="print-header" style={{ textAlign: 'center', marginBottom: '20px', paddingBottom: '20px', borderBottom: '1px solid #ddd' }}>
            <h1 style={{ fontSize: '24px', marginBottom: '5px' }}>HÓA ĐƠN THANH TOÁN</h1>
            <p style={{ color: '#666', margin: '5px 0' }}>Aurora Restaurant</p>
          </div>
          <div className="print-info" style={{ marginBottom: '20px' }}>
            <div style={{ display: 'flex', marginBottom: '5px' }}>
              <strong style={{ width: '120px' }}>Mã hóa đơn:</strong> #{order.id}
            </div>
            <div style={{ display: 'flex', marginBottom: '5px' }}>
              <strong style={{ width: '120px' }}>Bàn:</strong> {order.table_name || `Bàn ${order.table_id || 'N/A'}`}
            </div>
            <div style={{ display: 'flex', marginBottom: '5px' }}>
              <strong style={{ width: '120px' }}>Thời gian:</strong> {order.order_time ? new Date(order.order_time).toLocaleString('vi-VN') : 'N/A'}
            </div>
            <div style={{ display: 'flex', marginBottom: '5px' }}>
              <strong style={{ width: '120px' }}>Ngày in:</strong> {printDate} {printTime}
            </div>
          </div>
          <table className="print-table" style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f4f4f4' }}>
                <th style={{ padding: '8px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>STT</th>
                <th style={{ padding: '8px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Tên món</th>
                <th style={{ padding: '8px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>SL</th>
                <th style={{ padding: '8px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Đơn giá</th>
                <th style={{ padding: '8px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan="5" style={{ textAlign: 'center', padding: '8px' }}>Không có món ăn nào</td></tr>
              ) : (
                items.map((item, index) => (
                  <tr key={index}>
                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{index + 1}</td>
                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{item.food_name || item.name || 'N/A'}</td>
                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{item.quantity || 0}</td>
                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{formatCurrency(item.price)}</td>
                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{formatCurrency((item.price || 0) * (item.quantity || 1))}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div className="print-total" style={{ textAlign: 'right', fontWeight: 'bold', fontSize: '18px', paddingTop: '10px', borderTop: '1px solid #ddd' }}>
            Tổng cộng: {formatCurrency(order.total)}
          </div>
          <div className="print-footer" style={{ textAlign: 'center', marginTop: '30px', paddingTop: '20px', borderTop: '1px solid #ddd', color: '#666' }}>
            <p>Cảm ơn quý khách đã sử dụng dịch vụ!</p>
            <p>Hẹn gặp lại quý khách!</p>
          </div>
        </div>

        <div className="form-actions" style={{ marginTop: '20px', justifyContent: 'flex-end' }}>
          <button className="btn secondary" onClick={onClose}>Đóng</button>
          <button className="btn primary" onClick={handlePrint}><i className="fas fa-print"></i> Xuất In</button>
        </div>
      </div>
    </div>
  );
};

export default PrintPreviewModal;
