import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, Navigate, useLocation } from 'react-router-dom';
import useAuthStore from '../store/authStore';

const AppLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = () => {
    setDropdownOpen(false);
    setSidebarOpen(false);
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/dashboard', icon: 'fa-tachometer-alt', label: 'Tổng quan' },
    { path: '/tables', icon: 'fa-table', label: 'Quản lý bàn' },
    { path: '/menu', icon: 'fa-utensils', label: 'Quản lý menu' },
    { path: '/orders', icon: 'fa-shopping-cart', label: 'Đơn hàng' },
    { path: '/kitchen', icon: 'fa-fire', label: 'Nhà bếp' },
    { path: '/inventory', icon: 'fa-boxes', label: 'Kho hàng' },
    { path: '/users', icon: 'fa-users', label: 'Người dùng' },
    { path: '/cashier', icon: 'fa-money-bill', label: 'Thu ngân' }
  ];

  return (
    <div className="container">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'active' : ''}`}
        onClick={() => setSidebarOpen(false)}
      ></div>

      <div className={`sidebar ${sidebarOpen ? 'mobile-open' : ''}`}>
        <div className="logo">
          <h2>Aurora</h2>
          <div className="subtitle">Restaurant Management</div>
          <button className="sidebar-toggle" onClick={() => setSidebarOpen(false)}>
            <i className="fas fa-bars"></i>
          </button>
        </div>

        <ul className="nav">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;

            return (
              <li
                className={`nav-item ${isActive ? 'active' : ''}`}
                key={item.path}
                data-tooltip={item.label}
              >
                <NavLink to={item.path} onClick={() => setSidebarOpen(false)}>
                  <i className={`fas ${item.icon}`}></i>
                  <span>{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="main-content">
        <div className="header">
          <div className="header-left">
            <button className="mobile-toggle" onClick={() => setSidebarOpen(true)}>
              <i className="fas fa-bars"></i>
            </button>
            <div className="search-bar">
              <input type="text" placeholder="Tìm kiếm..." />
              <button type="button">
                <i className="fas fa-search"></i>
              </button>
            </div>
          </div>

          <div className="user-info">
            <span className="user-name">{user?.full_name || user?.fullname || user?.username || 'Admin'}</span>
            <div className="user-avatar">
              <i className="fas fa-user"></i>
            </div>
            <div className="dropdown">
              <button
                type="button"
                className="dropdown-toggle"
                onClick={() => setDropdownOpen((prev) => !prev)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '0 5px', fontSize: '16px' }}
              >
                <i className="fas fa-caret-down"></i>
              </button>
              {dropdownOpen && (
                <div className="dropdown-menu" style={{ display: 'block', right: 0, left: 'auto' }}>
                  <a href="#profile" onClick={(e) => e.preventDefault()}>
                    <i className="fas fa-user-cog"></i> Hồ sơ
                  </a>
                  <a
                    href="#logout"
                    onClick={(e) => {
                      e.preventDefault();
                      handleLogout();
                    }}
                  >
                    <i className="fas fa-sign-out-alt"></i> Đăng xuất
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="page-content">
          {children || <Outlet />}
        </div>
      </div>
    </div>
  );
};

export default AppLayout;
