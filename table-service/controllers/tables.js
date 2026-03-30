const Table = require('../../shared/models/Table');
const TableKey = require('../../shared/models/TableKey');
const Order = require('../../shared/models/Order');

const getTables = async (req, res) => {
  try {
    await updateTableStatusBasedOnKeys();
    const tables = await Table.find().sort({ name: 1 });
    res.json(tables.map(t => {
      const obj = t.toObject();
      obj.id = obj._id;
      return obj;
    }));
  } catch (error) {
    console.error('Error fetching tables:', error);
    res.status(500).json({ message: 'Lỗi khi lấy danh sách bàn' });
  }
};

const getTableById = async (req, res) => {
  try {
    const { id } = req.params;
    const table = await Table.findById(id);

    if (!table) {
      return res.status(404).json({ message: 'Không tìm thấy bàn' });
    }

    const obj = table.toObject();
    obj.id = obj._id;
    res.json(obj);
  } catch (error) {
    console.error('Error fetching table:', error);
    res.status(500).json({ message: 'Lỗi khi lấy thông tin bàn' });
  }
};

const createTable = async (req, res) => {
  try {
    const { name, status = 'Trống', is_buffet = false } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Tên bàn là bắt buộc' });
    }

    const table = await Table.create({ name, status, is_buffet });
    
    const obj = table.toObject();
    obj.id = obj._id;
    res.status(201).json(obj);
  } catch (error) {
    console.error('Error creating table:', error);
    res.status(500).json({ message: 'Lỗi khi tạo bàn mới' });
  }
};

const updateTable = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, status, is_buffet } = req.body;

    if (!name && !status && is_buffet === undefined) {
      return res.status(400).json({
        message: 'Cần cung cấp ít nhất một trường để cập nhật',
      });
    }

    const update = {};
    if (name) update.name = name;
    if (status) update.status = status;
    if (is_buffet !== undefined) update.is_buffet = is_buffet;

    const table = await Table.findByIdAndUpdate(id, update, { new: true });

    if (!table) {
      return res.status(404).json({ message: 'Không tìm thấy bàn' });
    }

    const obj = table.toObject();
    obj.id = obj._id;
    res.json(obj);
  } catch (error) {
    console.error('Error updating table:', error);
    res.status(500).json({ message: 'Lỗi khi cập nhật thông tin bàn' });
  }
};

const deleteTable = async (req, res) => {
  try {
    const { id } = req.params;

    const orderCount = await Order.countDocuments({
      tableId: id,
      status: { $ne: 'Đã thanh toán' }
    });

    if (orderCount > 0) {
      return res.status(400).json({ message: 'Không thể xóa bàn đang được sử dụng' });
    }

    const table = await Table.findByIdAndDelete(id);

    if (!table) {
      return res.status(404).json({ message: 'Không tìm thấy bàn' });
    }

    const obj = table.toObject();
    obj.id = obj._id;
    res.json({
      message: 'Đã xóa bàn thành công',
      table: obj,
    });
  } catch (error) {
    console.error('Error deleting table:', error);
    res.status(500).json({ message: 'Lỗi khi xóa bàn' });
  }
};

async function updateTableStatusBasedOnKeys() {
  try {
    const now = new Date();
    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);

    const validKeys = await TableKey.find({
      isValid: true,
      createdAt: { $gte: twoHoursAgo },
      expiresAt: { $gt: now }
    }).distinct('tableId');

    const validTableIds = validKeys.map(id => id.toString());

    const allTables = await Table.find();

    for (const table of allTables) {
      const hasValidKey = validTableIds.includes(table._id.toString());
      const shouldBeServing = hasValidKey;
      const currentStatus = table.status;

      if (shouldBeServing && currentStatus !== 'Đang phục vụ') {
        table.status = 'Đang phục vụ';
        await table.save();
      } else if (!shouldBeServing && currentStatus === 'Đang phục vụ') {
        table.status = 'Trống';
        await table.save();
      }
    }
  } catch (error) {
    console.error('❌ Lỗi khi cập nhật trạng thái bàn:', error);
  }
}

module.exports = {
  getTables,
  getTableById,
  createTable,
  updateTable,
  deleteTable,
  updateTableStatusBasedOnKeys
};
