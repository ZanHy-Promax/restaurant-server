import React from 'react';

const QRCodeModal = ({ isOpen, qrData, onClose }) => {
  if (!isOpen || !qrData) return null;

  const downloadQR = () => {
    const link = document.createElement('a');
    link.href = qrData.qr_code;
    link.download = `QR_Ban_${qrData.table_name}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const printQR = () => {
    const printContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>QR Code - Bàn ${qrData.table_name}</title>
            <style>
                body { font-family: Arial, sans-serif; text-align: center; margin: 20px; padding: 20px; }
                .qr-image { max-width: 300px; max-height: 300px; border: 2px solid #333; padding: 10px; }
                .table-info { font-size: 24px; font-weight: bold; margin: 20px 0; color: #333; }
                .instructions { font-size: 16px; color: #666; margin: 20px auto; max-width: 400px; }
                .qr-info { background: #f0f8f0; padding: 15px; border-radius: 10px; margin: 15px 0; border-left: 4px solid #28a745; }
                .restaurant-info { margin-top: 30px; font-size: 14px; color: #888; }
            </style>
        </head>
        <body>
            <h1>Aurora Restaurant</h1>
            <div class="table-info">BÀN ${qrData.table_name}</div>
            <div class="qr-container">
                <img src="${qrData.qr_code}" alt="QR Code" class="qr-image">
            </div>
            <div class="instructions">
                <p><strong>Hướng dẫn sử dụng:</strong></p>
                <p>1. Mở camera hoặc ứng dụng quét mã trên điện thoại</p>
                <p>2. Quét mã QR code này</p>
                <p>3. Chọn món yêu thích và gửi đơn hàng</p>
            </div>
            <div class="qr-info">
                <p><strong>Bảo mật:</strong> Mỗi lần quét tạo phiên sử dụng an toàn</p>
                <p><strong>Tự động:</strong> Mã hết tác dụng sau khi thanh toán</p>
            </div>
            <div class="restaurant-info">
                <p>Cảm ơn quý khách đã sử dụng dịch vụ!</p>
            </div>
        </body>
        </html>
    `;

    const win = window.open('', '_blank');
    win.document.write(printContent);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
      win.close();
    }, 500);
  };

  return (
    <div className="modal" style={{ display: 'flex' }} onClick={onClose}>
      <div className="modal-content text-center" onClick={(e) => e.stopPropagation()}>
        <span className="close-btn" onClick={onClose}>&times;</span>
        <h2>QR Code cho bàn {qrData.table_name}</h2>
        <div className="qr-container" style={{ margin: '20px 0', textAlign: 'center' }}>
          <img src={qrData.qr_code} alt="QR" style={{ maxWidth: '300px', maxHeight: '300px' }} />
        </div>
        <div className="qr-info" style={{ textAlign: 'left', background: '#f5f5f5', padding: '15px', borderRadius: '5px' }}>
          <p><strong>Loại:</strong> QR Code tĩnh (dành cho in ấn)</p>
          <p><strong>Link:</strong> <a href={qrData.url} target="_blank" rel="noreferrer">{qrData.url}</a></p>
          <p><em>Khách hàng có thể quét QR code này để truy cập web đặt món trực tiếp.</em></p>
        </div>
        <div className="form-actions" style={{ justifyContent: 'center', marginTop: '20px' }}>
          <button className="btn secondary" onClick={onClose}>Đóng</button>
          <button className="btn primary" onClick={downloadQR}>Tải xuống</button>
          <button className="btn primary" onClick={printQR}><i className="fas fa-print"></i> In QR Code</button>
        </div>
      </div>
    </div>
  );
};

export default QRCodeModal;
