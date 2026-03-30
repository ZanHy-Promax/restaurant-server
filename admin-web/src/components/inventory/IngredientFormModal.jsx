import React, { useState, useEffect } from 'react';
import apiClient from '../../services/apiClient';
import { toast } from 'react-toastify';

const IngredientFormModal = ({ isOpen, onClose, ingredientData, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    unit: '',
    quantity: 0
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ingredientData) {
      setFormData({
        name: ingredientData.name || '',
        unit: ingredientData.unit || '',
        quantity: ingredientData.quantity || 0
      });
    } else {
      setFormData({ name: '', unit: '', quantity: 0 });
    }
  }, [ingredientData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        name: formData.name,
        unit: formData.unit,
        quantity: parseFloat(formData.quantity)
      };

      if (ingredientData?.id) {
        await apiClient.put(`/inventory/ingredients/${ingredientData.id}`, payload);
        toast.success('Cập nhật nguyên liệu thành công');
      } else {
        await apiClient.post('/inventory/ingredients', payload);
        toast.success('Thêm nguyên liệu thành công');
      }

      onSuccess();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Có lỗi xảy ra khi lưu nguyên liệu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal" style={{ display: 'flex' }} onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <span className="close-btn" onClick={onClose}>&times;</span>
        <h2>{ingredientData ? 'Chỉnh sửa nguyên liệu' : 'Thêm nguyên liệu mới'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Tên nguyên liệu</label>
            <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
          </div>

          <div className="form-group">
            <label>Đơn vị</label>
            <input type="text" required value={formData.unit} onChange={(e) => setFormData({ ...formData, unit: e.target.value })} />
          </div>

          <div className="form-group">
            <label>Số lượng</label>
            <input type="number" min="0" step="0.01" required value={formData.quantity} onChange={(e) => setFormData({ ...formData, quantity: e.target.value })} />
          </div>

          <div className="form-actions">
            <button type="button" className="btn secondary" onClick={onClose}>Hủy</button>
            <button type="submit" className="btn primary" disabled={loading}>
              {loading ? 'Đang lưu...' : 'Lưu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default IngredientFormModal;
