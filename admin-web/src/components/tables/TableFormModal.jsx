import React, { useState, useEffect } from 'react';
import apiClient from '../../services/apiClient';
import { toast } from 'react-toastify';

const TableFormModal = ({ isOpen, onClose, tableData, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    capacity: 4,
    status: 'Trống',
    location: 'Tầng 1',
    note: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (tableData) {
      setFormData({
        name: tableData.name || '',
        capacity: tableData.capacity || 4,
        status: tableData.status || 'Trống',
        location: tableData.location || 'Tầng 1',
        note: tableData.note || ''
      });
    } else {
      setFormData({ name: '', capacity: 4, status: 'Trống', location: 'Tầng 1', note: '' });
    }
  }, [tableData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (tableData?.id) {
        await apiClient.put(`/tables/${tableData.id}`, formData);

        if (formData.status === 'Trống') {
          await apiClient.post(`/tables/${tableData.id}/invalidate-keys`).catch(() => {});
        }
        toast.success(`Cập nhật bàn ${formData.name} thành công`);
      } else {
        await apiClient.post('/tables', formData);
        toast.success('Thêm bàn mới thành công');
      }
      onSuccess();
      onClose();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Lỗi khi lưu thông tin bàn');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal" style={{ display: 'flex' }} onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <span className="close-btn" onClick={onClose}>&times;</span>
        <h2>{tableData ? `Chỉnh sửa bàn ${tableData.name}` : 'Thêm bàn mới'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Tên bàn</label>
            <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Sức chứa</label>
            <input type="number" min="1" required value={formData.capacity} onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })} />
          </div>
          <div className="form-group">
            <label>Trạng thái</label>
            <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
              <option value="Trống">Trống</option>
              <option value="Đang phục vụ">Đang phục vụ</option>
            </select>
          </div>
          <div className="form-group">
            <label>Vị trí</label>
            <select value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })}>
              <option value="Tầng 1">Tầng 1</option>
              <option value="Tầng 2">Tầng 2</option>
              <option value="Sân thượng">Sân thượng</option>
              <option value="Ngoài trời">Ngoài trời</option>
            </select>
          </div>
          <div className="form-group">
            <label>Ghi chú</label>
            <textarea rows="2" value={formData.note} onChange={(e) => setFormData({ ...formData, note: e.target.value })}></textarea>
          </div>
          <div className="form-actions">
            <button type="button" className="btn secondary" onClick={onClose}>Hủy</button>
            <button type="submit" className="btn primary" disabled={loading}>{loading ? 'Đang lưu...' : 'Lưu'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TableFormModal;
