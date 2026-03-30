import React, { useState } from 'react';
import apiClient from '../../services/apiClient';
import { toast } from 'react-toastify';

const TableDetailModal = ({ isOpen, table, onClose, onEdit, onGenerateQR, onDeleteSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  if (!isOpen || !table) return null;

  const handleDelete = async () => {
    try {
      setLoading(true);
      await apiClient.delete(`/tables/${table.id}`);
      toast.success('Xóa bàn thành công');
      setShowConfirmDelete(false);
      onDeleteSuccess();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Không thể xóa bàn');
    } finally {
      setLoading(false);
    }
  };

  const isOccupied = table.status?.toLowerCase().includes('đang phục vụ') || table.status === 'Occupied';

  if (showConfirmDelete) {
    return (
      <div className="modal" style={{ display: 'flex' }} onClick={onClose}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <h2>Xác nhận</h2>
          <p>Bạn có chắc chắn muốn xóa bàn <strong>{table.name}</strong>?</p>
          <div className="form-actions" style={{ marginTop: '20px' }}>
            <button className="btn secondary" onClick={() => setShowConfirmDelete(false)}>Hủy</button>
            <button className="btn danger" onClick={handleDelete} disabled={loading}>
              {loading ? 'Đang xóa...' : 'Xóa'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal" style={{ display: 'flex' }} onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <span className="close-btn" onClick={onClose}>&times;</span>
        <h2>Chi tiết bàn <span>{table.name}</span></h2>

        <div className="table-info" style={{ marginTop: '15px' }}>
          <div className="table-info-row" style={{ display: 'flex', marginBottom: '10px' }}>
            <div className="table-info-label" style={{ width: '100px', fontWeight: 'bold' }}>Sức chứa:</div>
            <div className="table-info-value">{table.capacity || 4} người</div>
          </div>
          <div className="table-info-row" style={{ display: 'flex', marginBottom: '10px' }}>
            <div className="table-info-label" style={{ width: '100px', fontWeight: 'bold' }}>Trạng thái:</div>
            <div className={`table-info-value status ${isOccupied ? 'occupied' : 'empty'}`}>
              {table.status || 'Trống'}
            </div>
          </div>
          <div className="table-info-row" style={{ display: 'flex', marginBottom: '10px' }}>
            <div className="table-info-label" style={{ width: '100px', fontWeight: 'bold' }}>Vị trí:</div>
            <div className="table-info-value">{table.location || 'Tầng 1'}</div>
          </div>
          <div className="table-info-row" style={{ display: 'flex', marginBottom: '10px' }}>
            <div className="table-info-label" style={{ width: '100px', fontWeight: 'bold' }}>Ghi chú:</div>
            <div className="table-info-value">{table.note || 'Không có ghi chú'}</div>
          </div>
        </div>

        <div className="form-actions" style={{ marginTop: '20px', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
          <button className="btn secondary" onClick={onClose}>Đóng</button>

          {!isOccupied && (
            <button className="btn success" onClick={() => onGenerateQR(table)}>
              <i className="fas fa-qrcode"></i> Tạo QR Code
            </button>
          )}

          <button className="btn warning" onClick={() => { onClose(); onEdit(table); }}>
            Chỉnh sửa
          </button>

          <button className="btn danger" onClick={() => setShowConfirmDelete(true)}>
            Xóa bàn
          </button>
        </div>
      </div>
    </div>
  );
};

export default TableDetailModal;
