import React from 'react';

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
};

const OrderDetailModal = ({ isOpen, onClose, order, onPrint }) => {
  if (!isOpen || !order) return null;

  const items = order.items || order.details || [];
  const statusClass = order.status === 'Đã thanh toán' ? 'status completed' : 'status pending';

  return (
    <div className="modal" style={{ display: 'flex' }} onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <span className="close-btn" onClick={onClose}>&times;</span>
        <h2>Chi tiết đơn hàng <span>#{order.id}</span></h2>

        <div className="order-info">
          <div className="order-info-row" style={{ display: 'flex', marginBottom: '10px' }}>
            <div className="order-info-label" style={{ width: '100px', fontWeight: 'bold' }}>Bàn:</div>
            <div className="order-info-value">{order.table_name || `Bàn ${order.table_id || 'N/A'}`}</div>
          </div>
          <div className="order-info-row" style={{ display: 'flex', marginBottom: '10px' }}>
            <div className="order-info-label" style={{ width: '100px', fontWeight: 'bold' }}>Thời gian:</div>
            <div className="order-info-value">
              {order.order_time ? new Date(order.order_time).toLocaleString('vi-VN') : 'N/A'}
            </div>
          </div>
          <div className="order-info-row" style={{ display: 'flex', marginBottom: '10px' }}>
            <div className="order-info-label" style={{ width: '100px', fontWeight: 'bold' }}>Trạng thái:</div>
            <div className={`order-info-value ${statusClass}`}>
              {order.status || 'Chưa xác định'}
            </div>
          </div>
        </div>

        <h3 style={{ marginTop: '20px', marginBottom: '10px' }}>Danh sách món ăn</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>STT</th>
              <th>Tên món</th>
              <th>Số lượng</th>
              <th>Đơn giá</th>
              <th>Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan="5" className="text-center">Không có món ăn nào</td>
              </tr>
            ) : (
              items.map((item, index) => (
                <tr key={index}>
                  <td>{index + 1}</td>
                  <td>{item.food_name || item.name || 'N/A'}</td>
                  <td>{item.quantity || 0}</td>
                  <td>{formatCurrency(item.price)}</td>
                  <td>{formatCurrency((item.price || 0) * (item.quantity || 1))}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="order-total" style={{ marginTop: '20px', textAlign: 'right', fontSize: '18px', fontWeight: 'bold' }}>
          Tổng cộng: {formatCurrency(order.total)}
        </div>

        <div className="form-actions" style={{ marginTop: '20px', justifyContent: 'flex-end' }}>
          <button className="btn secondary" onClick={onClose}>Đóng</button>
          <button className="btn primary" onClick={() => onPrint(order)}>
            <i className="fas fa-print"></i> In đơn hàng
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailModal;
