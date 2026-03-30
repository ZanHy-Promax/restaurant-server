import React, { useState } from 'react';
import apiClient from '../../services/apiClient';
import { toast } from 'react-toastify';

const CategoryManagerModal = ({ isOpen, onClose, categories, fetchCategories }) => {
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [categoryName, setCategoryName] = useState('');

  if (!isOpen) return null;

  const handleEdit = (category) => {
    setEditingId(category.id);
    setCategoryName(category.name);
  };

  const handleCancel = () => {
    setEditingId(null);
    setCategoryName('');
  };

  const handleDelete = async (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa danh mục này?')) {
      try {
        await apiClient.delete(`/menu/categories/${id}`);
        toast.success('Xóa danh mục thành công');
        fetchCategories();
      } catch (error) {
        toast.error('Không thể xóa danh mục, có thể danh mục đang chứa món ăn');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!categoryName.trim()) return;

    setLoading(true);
    try {
      if (editingId) {
        await apiClient.put(`/menu/categories/${editingId}`, { name: categoryName });
        toast.success('Cập nhật danh mục thành công');
      } else {
        await apiClient.post('/menu/categories', { name: categoryName });
        toast.success('Thêm danh mục thành công');
      }
      handleCancel();
      fetchCategories();
    } catch (error) {
      toast.error('Lỗi khi lưu danh mục');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal" style={{ display: 'flex' }} onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <span className="close-btn" onClick={onClose}>&times;</span>
        <h2>Quản lý danh mục</h2>

        <div className="categories-list" style={{ maxHeight: '200px', overflowY: 'auto', marginBottom: '15px' }}>
          {categories.map((category) => (
            <div key={category.id} className="category-item" style={{ display: 'flex', justifyContent: 'space-between', padding: '10px', borderBottom: '1px solid #ddd' }}>
              <div className="category-name">{category.name}</div>
              <div className="category-actions">
                <button className="btn small edit-category-btn" onClick={() => handleEdit(category)}>
                  <i className="fas fa-edit"></i>
                </button>
                <button className="btn small danger delete-category-btn" onClick={() => handleDelete(category.id)}>
                  <i className="fas fa-trash"></i>
                </button>
              </div>
            </div>
          ))}
          {categories.length === 0 && <p style={{ textAlign: 'center', color: '#888' }}>Chưa có danh mục nào</p>}
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Tên danh mục</label>
            <input type="text" required value={categoryName} onChange={(e) => setCategoryName(e.target.value)} />
          </div>
          <div className="form-actions">
            {editingId && <button type="button" className="btn secondary" onClick={handleCancel}>Hủy sửa</button>}
            <button type="submit" className="btn primary" disabled={loading}>
              {loading ? 'Đang lưu...' : (editingId ? 'Cập nhật danh mục' : 'Thêm danh mục')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CategoryManagerModal;
