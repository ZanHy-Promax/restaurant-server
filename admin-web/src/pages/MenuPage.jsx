import React, { useState, useEffect, useMemo } from 'react';
import apiClient from '../services/apiClient';
import { toast } from 'react-toastify';

import FoodCard from '../components/menu/FoodCard';
import FoodFormModal from '../components/menu/FoodFormModal';
import CategoryManagerModal from '../components/menu/CategoryManagerModal';

const MenuPage = () => {
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Modal states
  const [foodFormOpen, setFoodFormOpen] = useState(false);
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);
  const [selectedFoodForForm, setSelectedFoodForForm] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [catsRes, foodsRes] = await Promise.all([
        apiClient.get('/menu/categories'),
        apiClient.get('/menu/foods')
      ]);
      setCategories(catsRes);
      setFoods(foodsRes);
    } catch (e) {
      toast.error('Lỗi khi tải dữ liệu menu!');
    } finally {
      setLoading(false);
    }
  };

  const handleAddFood = () => {
    setSelectedFoodForForm(null);
    setFoodFormOpen(true);
  };

  const handleEditFood = (food) => {
    setSelectedFoodForForm(food);
    setFoodFormOpen(true);
  };

  const handleDeleteFood = async (food, force = false) => {
    const confirmMsg = force 
      ? `Món ${food.name} đã có trong đơn hàng. Bắt buộc xóa bằng cách đánh dấu "ngừng bán"?` 
      : `Bạn có chắc chắn muốn xóa món ${food.name}?`;
      
    if (window.confirm(confirmMsg)) {
      try {
        const url = force ? `/menu/foods/${food.id}?force=true` : `/menu/foods/${food.id}`;
        await apiClient.delete(url);

        // Xóa hình ảnh nếu URL của chính hệ thống
        if (food.image_url && food.image_url.startsWith('/api/images/foods/')) {
          try {
            const filename = food.image_url.split('/').pop();
            await apiClient.delete(`/images/foods/${filename}`);
          } catch (e) {
            console.log('Không xóa được file ảnh hoặc url không hợp lệ', e);
          }
        }

        toast.success('Xóa món ăn thành công');
        fetchData();
      } catch (error) {
        if (error.response?.data?.canForceDelete && !force) {
          handleDeleteFood(food, true);
        } else {
          toast.error(error.response?.data?.message || 'Không thể xóa món ăn');
        }
      }
    }
  };

  const filteredFoods = useMemo(() => {
    return foods.filter(f => {
      const matchCat = categoryFilter === 'all' || f.category_id === parseInt(categoryFilter);
      return matchCat;
    });
  }, [foods, categoryFilter]);

  if (loading) return <div style={{ padding: '20px' }}>Đang tải dữ liệu menu...</div>;

  return (
    <div className="page" style={{ display: 'block', opacity: 1 }}>
      <h2>Quản lý menu</h2>
      
      <div className="action-bar">
        <div className="action-buttons">
          <button className="btn primary" onClick={handleAddFood}>
            <i className="fas fa-plus"></i> Thêm món ăn
          </button>
          <button className="btn secondary" onClick={() => setCategoryManagerOpen(true)}>
            <i className="fas fa-tags"></i> Quản lý danh mục
          </button>
        </div>
        <div className="filter">
          <label><i className="fas fa-filter"></i> Lọc theo danh mục:</label>
          <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
            <option value="all">Tất cả danh mục</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="menu-grid" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
        gap: '20px',
        marginTop: '20px'
      }}>
        {filteredFoods.map(food => {
          const cat = categories.find(c => c.id === food.category_id);
          return (
            <FoodCard 
              key={food.id} 
              food={food} 
              categoryName={cat ? cat.name : 'Không có danh mục'}
              onEdit={handleEditFood}
              onDelete={handleDeleteFood}
            />
          );
        })}

        {filteredFoods.length === 0 && (
          <div className="empty-menu" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '50px 0', background: 'white', borderRadius: '10px' }}>
            <i className="fas fa-utensils" style={{ fontSize: '48px', color: '#ccc', marginBottom: '15px' }}></i>
            <h3>Không có món ăn nào</h3>
            <p>Hãy thêm món ăn mới để hiển thị tại đây</p>
            <button className="btn primary" onClick={handleAddFood} style={{ marginTop: '15px' }}>
              <i className="fas fa-plus"></i> Thêm món ăn
            </button>
          </div>
        )}
      </div>

      {/* Modals */}
      <FoodFormModal 
        isOpen={foodFormOpen}
        onClose={() => setFoodFormOpen(false)}
        foodData={selectedFoodForForm}
        categories={categories}
        onSuccess={fetchData}
      />
      
      <CategoryManagerModal 
        isOpen={categoryManagerOpen}
        onClose={() => setCategoryManagerOpen(false)}
        categories={categories}
        fetchCategories={async () => {
          const catsRes = await apiClient.get('/menu/categories');
          setCategories(catsRes);
        }}
      />
    </div>
  );
};

export default MenuPage;
