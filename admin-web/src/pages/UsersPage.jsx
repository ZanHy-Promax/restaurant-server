import React, { useState, useEffect } from 'react';
import apiClient from '../services/apiClient';
import { toast } from 'react-toastify';

import UserFormModal from '../components/users/UserFormModal';

const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/users');
      setUsers(res);
    } catch (e) {
      toast.error('Lỗi khi tải danh sách người dùng!');
    } finally {
      setLoading(false);
    }
  };

  const handleAddClick = () => {
    setSelectedUser(null);
    setFormModalOpen(true);
  };

  const handleEditClick = async (id) => {
    try {
      const userDetail = await apiClient.get(`/users/${id}`);
      setSelectedUser(userDetail);
      setFormModalOpen(true);
    } catch (e) {
      toast.error('Không thể lấy chi tiết người dùng');
    }
  };

  const handleDeleteClick = async (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa người dùng này?')) {
      try {
        await apiClient.delete(`/users/${id}`);
        toast.success('Xóa người dùng thành công');
        fetchUsers();
      } catch (error) {
        toast.error(error.response?.data?.message || 'Không thể xóa người dùng');
      }
    }
  };

  return (
    <div className="page" style={{ display: 'block', opacity: 1 }}>
      <h2>Quản lý người dùng</h2>
      
      <div className="action-bar">
        <button className="btn primary" onClick={handleAddClick}>
          <i className="fas fa-user-plus"></i> Thêm người dùng
        </button>
      </div>

      <table className="data-table">
        <thead>
          <tr>
            <th>STT</th>
            <th>Tên đăng nhập</th>
            <th>Họ tên</th>
            <th>Vai trò</th>
            <th>Email</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan="6" className="text-center">Đang tải dữ liệu...</td></tr>
          ) : users.length === 0 ? (
            <tr><td colSpan="6" className="text-center">Không có người dùng nào</td></tr>
          ) : (
            users.map((user, index) => (
              <tr key={user.id}>
                <td>{index + 1}</td>
                <td style={{ fontWeight: '500' }}>{user.username}</td>
                <td>{user.full_name || '-'}</td>
                <td><span className="status completed" style={{ background: '#f8f9fa', color: '#333' }}>{user.role_name}</span></td>
                <td>{user.email || '-'}</td>
                <td>
                  <button className="btn small edit-btn" onClick={() => handleEditClick(user.id)}>
                    <i className="fas fa-edit"></i>
                  </button>
                  <button className="btn small danger delete-btn" onClick={() => handleDeleteClick(user.id)} style={{ marginLeft: '5px' }}>
                    <i className="fas fa-trash"></i>
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* Modal */}
      <UserFormModal 
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        userData={selectedUser}
        onSuccess={fetchUsers}
      />
    </div>
  );
};

export default UsersPage;
