import React, { useState, useEffect } from 'react';
import apiClient from '../services/apiClient';
import { toast } from 'react-toastify';

import IngredientFormModal from '../components/inventory/IngredientFormModal';

const InventoryPage = () => {
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('all'); // 'all' or 'low-stock'

  // Modal
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [selectedIngredient, setSelectedIngredient] = useState(null);

  useEffect(() => {
    fetchData(viewMode);
  }, [viewMode]);

  const fetchData = async (mode) => {
    setLoading(true);
    try {
      const endpoint = mode === 'low-stock' ? '/inventory/low-stock/list' : '/inventory/ingredients';
      const res = await apiClient.get(endpoint);
      setIngredients(res);
      
      if (mode === 'low-stock' && res.length === 0) {
        toast.info('Không có nguyên liệu nào sắp hết!');
        setViewMode('all'); // Fallback to all items if low-stock is empty
      }
    } catch (e) {
      toast.error('Lỗi khi tải dữ liệu kho hàng!');
    } finally {
      setLoading(false);
    }
  };

  const handleAddClick = () => {
    setSelectedIngredient(null);
    setFormModalOpen(true);
  };

  const handleEditClick = (ingredient) => {
    setSelectedIngredient(ingredient);
    setFormModalOpen(true);
  };

  const handleDeleteClick = async (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa nguyên liệu này?')) {
      try {
        await apiClient.delete(`/inventory/ingredients/${id}`);
        toast.success('Xóa nguyên liệu thành công');
        fetchData(viewMode);
      } catch (error) {
        toast.error(error.response?.data?.message || 'Không thể xóa nguyên liệu');
      }
    }
  };

  const toggleViewMode = () => {
    setViewMode(prev => prev === 'all' ? 'low-stock' : 'all');
  };

  return (
    <div className="page" style={{ display: 'block', opacity: 1 }}>
      <h2>Quản lý kho hàng {viewMode === 'low-stock' && <span style={{ color: '#e74c3c' }}>(Sắp hết)</span>}</h2>
      
      <div className="action-bar" style={{ justifyContent: 'flex-start', gap: '15px' }}>
        <button className="btn primary" onClick={handleAddClick}>
          <i className="fas fa-plus"></i> Thêm nguyên liệu
        </button>
        <button className={`btn ${viewMode === 'low-stock' ? 'secondary' : 'warning'}`} onClick={toggleViewMode}>
          {viewMode === 'low-stock' ? (
             <><i className="fas fa-boxes"></i> Xem tất cả</>
          ) : (
             <><i className="fas fa-exclamation-triangle"></i> Nguyên liệu sắp hết</>
          )}
        </button>
      </div>

      <table className="data-table">
        <thead>
          <tr>
            <th>STT</th>
            <th>Tên nguyên liệu</th>
            <th>Đơn vị</th>
            <th>Số lượng</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan="5" className="text-center">Đang tải dữ liệu...</td></tr>
          ) : ingredients.length === 0 ? (
            <tr><td colSpan="5" className="text-center">Không có nguyên liệu nào</td></tr>
          ) : (
            ingredients.map((item, index) => (
              <tr key={item.id}>
                <td>{index + 1}</td>
                <td>{item.name}</td>
                <td>{item.unit}</td>
                <td>
                  <span style={{ 
                    color: viewMode === 'low-stock' ? '#e74c3c' : 'inherit',
                    fontWeight: viewMode === 'low-stock' ? 'bold' : 'normal'
                  }}>
                    {item.quantity}
                  </span>
                </td>
                <td>
                  <button className="btn small edit-btn" onClick={() => handleEditClick(item)}>
                    <i className="fas fa-edit"></i>
                  </button>
                  <button className="btn small danger delete-btn" onClick={() => handleDeleteClick(item.id)} style={{ marginLeft: '5px' }}>
                    <i className="fas fa-trash"></i>
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* Modal */}
      <IngredientFormModal 
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        ingredientData={selectedIngredient}
        onSuccess={() => fetchData(viewMode)}
      />
    </div>
  );
};

export default InventoryPage;
