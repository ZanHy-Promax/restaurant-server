const bcrypt = require('bcrypt');
const { db } = require('../../shared');
const User = require('../../shared/models/User');
const Log = require('../../shared/models/Log');

const { auth } = require('../../shared');

// Static roles map (không cần collection roles nữa)
const ROLES = [
  { id: 1, name: 'admin' },
  { id: 2, name: 'manager' },
  { id: 3, name: 'cashier' },
  { id: 4, name: 'kitchen' },
  { id: 5, name: 'guest' },
];

const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: 'Tên đăng nhập và mật khẩu là bắt buộc' });
    }

    const user = await User.findOne({ username });

    if (!user) {
      return res.status(401).json({ message: 'Tên đăng nhập hoặc mật khẩu không đúng' });
    }

    let isPasswordValid = false;

    if (user.password.startsWith('$2')) {
      try {
        isPasswordValid = await bcrypt.compare(password, user.password);
      } catch (error) {
        console.error('Lỗi khi so sánh mật khẩu:', error);
        isPasswordValid = false;
      }
    } else {
      isPasswordValid = (password === user.password);
      if (isPasswordValid) {
        try {
          const hashedPassword = await bcrypt.hash(password, 10);
          user.password = hashedPassword;
          await user.save();
        } catch (error) {
          console.error('Lỗi khi cập nhật mật khẩu mã hóa:', error);
        }
      }
    }

    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Tên đăng nhập hoặc mật khẩu không đúng' });
    }

    const token = auth.generateToken(user);

    await Log.create({ userId: user._id, action: 'Đăng nhập' });

    const { password: _, ...userObj } = user.toObject();
    userObj.id = userObj._id;
    res.json({ user: userObj, token });
  } catch (error) {
    console.error('Error during login:', error);
    res.status(500).json({ message: 'Lỗi khi đăng nhập' });
  }
};

const getCurrentUser = async (req, res) => {
  try {
    const { id } = req.user;

    const user = await User.findById(id).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    }

    const userObj = user.toObject();
    userObj.id = userObj._id;
    res.json(userObj);
  } catch (error) {
    console.error('Error fetching current user:', error);
    res.status(500).json({ message: 'Lỗi khi lấy thông tin người dùng' });
  }
};

module.exports = {
  login,
  getCurrentUser,
  ROLES,
};
