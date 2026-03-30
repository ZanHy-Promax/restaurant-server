import React, { useState, useEffect } from 'react';
import apiClient from '../../services/apiClient';
import { toast } from 'react-toastify';

const UserFormModal = ({ isOpen, onClose, userData, onSuccess }) => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    role_id: 2,
    full_name: '',
    email: '',
    phone_number: '',
    age: '',
    address: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (userData) {
      setFormData({
        username: userData.username || '',
        password: '',
        role_id: userData.role_id || 2,
        full_name: userData.full_name || '',
        email: userData.email || '',
        phone_number: userData.phone_number || '',
        age: userData.age || '',
        address: userData.address || ''
      });
    } else {
      setFormData({
        username: '',
        password: '',
        role_id: 2,
        full_name: '',
        email: '',
        phone_number: '',
        age: '',
        address: ''
      });
    }
  }, [userData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        username: formData.username,
        role_id: parseInt(formData.role_id),
        full_name: formData.full_name,
        email: formData.email,
        phone_number: formData.phone_number,
        age: formData.age ? parseInt(formData.age) : null,
        address: formData.address
      };

      if (formData.password) {
        payload.password = formData.password;
      }

      const isNewUser = !userData?.id;

      if (isNewUser) {
        if (!payload.password) {
          toast.warning('Mật khẩu là bắt buộc khi thêm người dùng mới');
          setLoading(false);
          return;
        }
        await apiClient.post('/users', payload);
        toast.success('Thêm người dùng thành công');
      } else {
        await apiClient.put(`/users/${userData.id}`, payload);
        toast.success('Cập nhật người dùng thành công');
      }

      onSuccess();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Có lỗi xảy ra khi lưu thông tin người dùng');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal" style={{ display: 'flex' }} onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <span className="close-btn" onClick={onClose}>&times;</span>
        <h2>{userData ? 'Chỉnh sửa người dùng' : 'Thêm người dùng mới'}</h2>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
          <div className="form-group">
            <label>Tên đăng nhập <span style={{ color: 'red' }}>*</span></label>
            <input type="text" required value={formData.username} onChange={(e) => setFormData({ ...formData, username: e.target.value })} />
          </div>

          <div className="form-group">
            <label>Mật khẩu {!userData && <span style={{ color: 'red' }}>*</span>}</label>
            <input
              type="password"
              required={!userData}
              placeholder={userData ? '(Bỏ trống nếu không đổi)' : ''}
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Vai trò <span style={{ color: 'red' }}>*</span></label>
            <select required value={formData.role_id} onChange={(e) => setFormData({ ...formData, role_id: e.target.value })}>
              <option value="1">Admin</option>
              <option value="2">Nhân viên</option>
              <option value="3">Đầu bếp</option>
            </select>
          </div>

          <div className="form-group">
            <label>Họ tên</label>
            <input type="text" value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} />
          </div>

          <div className="form-group">
            <label>Email</label>
            <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
          </div>

          <div className="form-group">
            <label>Số điện thoại</label>
            <input type="text" value={formData.phone_number} onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })} />
          </div>

          <div className="form-group">
            <label>Tuổi</label>
            <input type="number" min="18" max="100" value={formData.age} onChange={(e) => setFormData({ ...formData, age: e.target.value })} />
          </div>

          <div className="form-group" style={{ gridColumn: 'span 2' }}>
            <label>Địa chỉ</label>
            <textarea rows="2" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })}></textarea>
          </div>

          <div className="form-actions" style={{ gridColumn: 'span 2', justifyContent: 'flex-end', marginTop: '10px' }}>
            <button type="button" className="btn secondary" onClick={onClose} disabled={loading}>Hủy</button>
            <button type="submit" className="btn primary" disabled={loading}>
              {loading ? 'Đang lưu...' : 'Lưu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserFormModal;
