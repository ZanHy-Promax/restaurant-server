import React, { useState, useEffect, useRef } from 'react';
import apiClient from '../../services/apiClient';
import { getConfig } from '../../services/config';
import { toast } from 'react-toastify';

const resolvePreviewUrl = (url) => {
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

const FoodFormModal = ({ isOpen, onClose, foodData, categories, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    category_id: '',
    price: 0,
    description: '',
    image_url: ''
  });
  const [previewImage, setPreviewImage] = useState('/img/default-food.jpg');
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      if (foodData) {
        setFormData({
          name: foodData.name || '',
          category_id: foodData.category_id || '',
          price: foodData.price || 0,
          description: foodData.description || '',
          image_url: foodData.image_url || ''
        });
        setPreviewImage(resolvePreviewUrl(foodData.image_url));
      } else {
        setFormData({
          name: '',
          category_id: '',
          price: 0,
          description: '',
          image_url: ''
        });
        setPreviewImage('/img/default-food.jpg');
      }
      setSelectedFile(null);
    }
  }, [isOpen, foodData]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = (event) => setPreviewImage(event.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      let finalImageUrl = formData.image_url;

      if (selectedFile) {
        const uploadData = new FormData();
        uploadData.append('image', selectedFile);
        const imgRes = await apiClient.post('/images/foods', uploadData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        finalImageUrl = imgRes.url;
      }

      const payload = {
        ...formData,
        price: Number(formData.price),
        image_url: finalImageUrl
      };

      if (foodData?.id) {
        await apiClient.put(`/menu/foods/${foodData.id}`, payload);
        toast.success('Cập nhật món ăn thành công');
      } else {
        await apiClient.post('/menu/foods', payload);
        toast.success('Thêm món ăn mới thành công');
      }

      onSuccess();
      onClose();
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Có lỗi xảy ra khi lưu món ăn');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal" style={{ display: 'flex' }} onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <span className="close-btn" onClick={onClose}>&times;</span>
        <h2>{foodData ? 'Chỉnh sửa món ăn' : 'Thêm món ăn mới'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Tên món ăn</label>
            <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
          </div>

          <div className="form-group">
            <label>Danh mục</label>
            <select required value={formData.category_id} onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}>
              <option value="">-- Chọn danh mục --</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Giá (VNĐ)</label>
            <input type="number" min="0" step="1000" required value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} />
          </div>

          <div className="form-group">
            <label>Mô tả</label>
            <textarea rows="3" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}></textarea>
          </div>

          <div className="form-group">
            <label>Hình ảnh</label>
            <div className="image-upload-container">
              <input type="file" accept="image/*" onChange={handleFileChange} ref={fileInputRef} />
              <div className="image-preview" onClick={() => fileInputRef.current?.click()} style={{ cursor: 'pointer' }}>
                <img src={previewImage} alt="Xem trước" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            </div>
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

export default FoodFormModal;
