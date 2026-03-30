import React from 'react';
import apiClient from '../../services/apiClient';
import { getConfig } from '../../services/config';

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};

const resolveImageUrl = (url) => {
  const { API_URL } = getConfig();
  const apiOrigin = (API_URL || '').replace(/\/api\/?$/, '');

  if (!url) return '/img/default-food.jpg';
  if (url.startsWith('http')) return url;
  if (url.startsWith('/api/images')) return `${apiOrigin}${url}`;
  if (url.includes('/uploads/') || url.includes('/foods/')) {
    return `${API_URL}/images/foods/${url.split('/').pop()}`;
  }
  return '/img/default-food.jpg';
};

const FoodCard = ({ food, categoryName, onEdit, onDelete }) => {
  const imageUrl = resolveImageUrl(food.image_url);

  return (
    <div className="food-card">
      <div className="food-select">
        <input type="checkbox" className="food-checkbox" data-id={food.id} />
      </div>
      <div className="food-category-badge">{categoryName}</div>
      <div className="food-image" style={{ backgroundImage: `url('${imageUrl}')` }}></div>
      <div className="food-info">
        <div className="food-name">{food.name}</div>
        <div className="food-category"><i className="fas fa-tag"></i> {categoryName}</div>
        <div className="food-price">{formatCurrency(food.price)}</div>
        <div className="food-actions">
          <button className="btn edit-btn" onClick={() => onEdit(food)}>
            <i className="fas fa-edit"></i> Sửa
          </button>
          <button className="btn delete-btn" onClick={() => onDelete(food)}>
            <i className="fas fa-trash"></i> Xóa
          </button>
        </div>
      </div>
    </div>
  );
};

export default FoodCard;
