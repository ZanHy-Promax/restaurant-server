const bcrypt = require('bcrypt');
const User = require('../../shared/models/User');
const Log = require('../../shared/models/Log');
const Order = require('../../shared/models/Order');

// roles hardcoded
const ROLES_MAP = {
  1: 'admin', 2: 'manager', 3: 'cashier', 4: 'kitchen', 5: 'guest'
};
const ROLES_LIST = Object.entries(ROLES_MAP).map(([id, name]) => ({ id: Number(id), name }));

const safeUser = (user) => {
  if (!user) return null;
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.password;
  obj.id = obj._id;
  return obj;
};

const getUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ username: 1 });
    res.json(users.map(safeUser));
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Lỗi khi lấy danh sách người dùng' });
  }
};

const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select('-password');
    if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    res.json(safeUser(user));
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ message: 'Lỗi khi lấy thông tin người dùng' });
  }
};

const createUser = async (req, res) => {
  try {
    const { username, password, role_id, full_name, phone_number, age, email, address } = req.body;

    if (!username || !password || !role_id) {
      return res.status(400).json({ message: 'Tên đăng nhập, mật khẩu và vai trò là bắt buộc' });
    }

    const existing = await User.findOne({ username });
    if (existing) return res.status(400).json({ message: 'Tên đăng nhập đã tồn tại' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const role_name = ROLES_MAP[role_id] || 'guest';

    const user = await User.create({
      username, password: hashedPassword, role_id, role_name,
      full_name: full_name || null,
      phone_number: phone_number || null,
      age: age || null,
      email: email || null,
      address: address || null,
    });

    res.status(201).json(safeUser(user));
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ message: 'Lỗi khi tạo người dùng mới' });
  }
};

const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { role_id, full_name, phone_number, age, email, address, password } = req.body;

    // Authorization check
    const requesterId = req.user.id ? req.user.id.toString() : null;
    const isAdmin = req.user.role_id == 1;

    if (requesterId !== id.toString() && !isAdmin) {
      return res.status(403).json({ message: 'Không có quyền cập nhật thông tin người dùng khác' });
    }
    if (role_id && !isAdmin) {
      return res.status(403).json({ message: 'Không có quyền cập nhật vai trò' });
    }

    const update = {};
    if (role_id !== undefined) {
      update.role_id = role_id;
      update.role_name = ROLES_MAP[role_id] || 'guest';
    }
    if (full_name !== undefined)    update.full_name = full_name;
    if (phone_number !== undefined) update.phone_number = phone_number;
    if (age !== undefined)          update.age = age;
    if (email !== undefined)        update.email = email;
    if (address !== undefined)      update.address = address;
    if (password) update.password = await bcrypt.hash(password, 10);

    const user = await User.findByIdAndUpdate(id, update, { new: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng' });

    res.json(safeUser(user));
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ message: 'Lỗi khi cập nhật thông tin người dùng' });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng' });

    // Check if user has orders (use string comparison for ObjectId)
    const orderCount = await Order.countDocuments({ userId: user._id });
    if (orderCount > 0) {
      return res.status(400).json({ message: 'Không thể xóa người dùng đã có đơn hàng' });
    }

    await Log.deleteMany({ userId: user._id });
    await User.findByIdAndDelete(id);

    res.json({ message: 'Đã xóa người dùng thành công', user: safeUser(user) });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ message: 'Lỗi khi xóa người dùng' });
  }
};

const getRoles = async (req, res) => {
  res.json(ROLES_LIST);
};

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  getRoles,
};
