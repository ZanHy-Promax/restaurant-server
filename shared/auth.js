require('dotenv').config({ path: '../.env' });
const jwt = require('jsonwebtoken');

// Tạo JWT token
function generateToken(user) {
  // Support cả MongoDB _id (ObjectId) và SQL id (integer)
  const userId = user._id ? user._id.toString() : user.id;
  return jwt.sign(
    { 
      id: userId, 
      username: user.username, 
      role_id: user.role_id,
      role_name: user.role_name
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );
}

// Middleware xác thực token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ message: 'Không có token xác thực' });
  }
  
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Token không hợp lệ hoặc đã hết hạn' });
    }
    
    req.user = user;
    next();
  });
}

// Middleware kiểm tra quyền
function authorizeRole(roles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Chưa xác thực người dùng' });
    }
    
    if (roles.length && !roles.includes(req.user.role_id)) {
      return res.status(403).json({ message: 'Không có quyền truy cập' });
    }
    
    next();
  };
}

module.exports = {
  generateToken,
  authenticateToken,
  authorizeRole
};
