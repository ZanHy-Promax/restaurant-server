import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../services/apiClient';
import useAuthStore from '../store/authStore';
import { toast } from 'react-toastify';
import '../../css/login.css';

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorText, setErrorText] = useState('');

  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const token = useAuthStore((state) => state.token);

  useEffect(() => {
    // Nếu đã đăng nhập thì tự động vô dashboard
    if (token) {
      verifyToken();
    }
    // Lấy remember-me nếu có
    const savedUsername = localStorage.getItem('remember_username');
    if (savedUsername) {
      setUsername(savedUsername);
      setRememberMe(true);
    }
  }, [token]);

  const verifyToken = async () => {
    try {
      setLoading(true);
      const user = await apiClient.get('/users/me');
      setAuth(token, user);
      navigate('/dashboard');
    } catch (err) {
      console.error('Invalid token', err);
      // AuthStore interceptor rớt 401 tự động logout, không cần handle ở đây
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setErrorText('Vui lòng nhập tên đăng nhập và mật khẩu');
      return;
    }

    setLoading(true);
    setErrorText('');

    try {
      const data = await apiClient.post('/users/login', { username, password });
      
      if (rememberMe) {
        localStorage.setItem('remember_username', username);
      } else {
        localStorage.removeItem('remember_username');
      }

      setAuth(data.token, data.user);
      toast.success('Đăng nhập thành công!');
      navigate('/dashboard');
    } catch (error) {
      console.error('Lỗi đăng nhập:', error);
      const msg = error.response?.data?.message || 'Không thể đăng nhập. Vui lòng thử lại sau.';
      setErrorText(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page" style={{ minHeight: '100vh', width: '100vw', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="aurora-background" aria-hidden="true">
        <div className="aurora-light aurora-light-1"></div>
        <div className="aurora-light aurora-light-2"></div>
        <div className="aurora-light aurora-light-3"></div>
      </div>
      <div className="login-container">
        <div className="login-card">
          <div className="login-header">
            <div className="logo-container">
              <div className="logo-icon">✨</div>
              <h1 className="logo-text">Aurora</h1>
              <p className="logo-subtitle">Restaurant Management</p>
            </div>
          </div>

          <div className="login-form-container">
            <h2 className="form-title">
              <i className="fas fa-sign-in-alt"></i>
              Đăng nhập hệ thống
            </h2>
            <p className="form-subtitle">Vui lòng nhập thông tin để truy cập</p>

            <form onSubmit={handleLogin} className="login-form">
              <div className="form-group">
                <label htmlFor="username">
                  <i className="fas fa-user"></i> Tên đăng nhập
                </label>
                <input
                  type="text"
                  id="username"
                  required
                  placeholder="Nhập tên đăng nhập"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">
                  <i className="fas fa-lock"></i> Mật khẩu
                </label>
                <div className="password-input-container">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    required
                    placeholder="Nhập mật khẩu"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    <i className={showPassword ? "fas fa-eye-slash" : "fas fa-eye"}></i>
                  </button>
                </div>
              </div>

              <div className="form-options">
                <label className="remember-me">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span className="checkmark"></span>
                  Ghi nhớ đăng nhập
                </label>
              </div>

              <button type="submit" className="login-btn" disabled={loading}>
                {!loading ? (
                  <span className="btn-text">Đăng nhập</span>
                ) : (
                  <span className="btn-loading">
                    <i className="fas fa-spinner fa-spin"></i> Đang xử lý...
                  </span>
                )}
              </button>
            </form>

            {errorText && (
              <div className="error-message" style={{ display: 'block', color: '#ff4d4f', marginTop: '15px' }}>
                <i className="fas fa-exclamation-triangle"></i> <span>{errorText}</span>
              </div>
            )}
          </div>

          <div className="login-footer">
            <p>&copy; 2024 Aurora Restaurant. All rights reserved.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
