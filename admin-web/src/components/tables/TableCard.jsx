import React from 'react';

const TableCard = ({ table, onViewDetail, onGenerateQR }) => {
  const isOccupied = table.status?.toLowerCase().includes('đang phục vụ') || table.status === 'Occupied';
  const cardClass = `table-card ${isOccupied ? 'occupied' : 'empty'}`;

  return (
    <div className={cardClass} onClick={() => onViewDetail(table)}>
      <div className="table-number">{table.name}</div>
      <div className="table-capacity">
        <i className="fas fa-users"></i> {table.capacity || 4} người
      </div>
      <div className="table-location">
        <i className="fas fa-map-marker-alt"></i> {table.location || 'Tầng 1'}
      </div>
      <div className={`table-status ${isOccupied ? 'occupied' : 'empty'}`}>
        {table.status || 'Trống'}
      </div>
      <div className="table-actions">
        {!isOccupied && (
          <button 
            className="btn primary generate-qr-btn" 
            onClick={(e) => { e.stopPropagation(); onGenerateQR(table); }}
          >
            <i className="fas fa-qrcode"></i> Tạo QR
          </button>
        )}
        <button 
          className="btn secondary view-table-btn" 
          onClick={(e) => { e.stopPropagation(); onViewDetail(table); }}
        >
          <i className="fas fa-info-circle"></i>
        </button>
      </div>
    </div>
  );
};

export default TableCard;
