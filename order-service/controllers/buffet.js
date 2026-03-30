const Order = require('../../shared/models/Order');
const Table = require('../../shared/models/Table');
const TableKey = require('../../shared/models/TableKey');

const getBuffetPrice = (req, res) => {
  const buffetPrice = 299000;
  res.json({
    price: buffetPrice,
    formatted_price: new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })
      .format(buffetPrice) + '/người'
  });
};

const createBuffetOrder = async (req, res) => {
  try {
    const { table_id, table_key, buffet_session_id, buffet_price, user_id,
            free_drink_id, buffet_package_id, buffet_package_name } = req.body;

    const isStaffRequest = !!user_id;

    if (!table_id || !buffet_session_id) {
      return res.status(400).json({ message: 'Thiếu thông tin bàn hoặc session ID' });
    }

    if (!isStaffRequest && !table_key) {
      return res.status(400).json({ message: 'Thiếu table_key' });
    }

    if (!isStaffRequest || table_key) {
      const keyValid = await TableKey.findOne({
        keyValue: table_key,
        tableId: table_id,
        isValid: true,
        expiresAt: { $gt: new Date() }
      });

      if (!keyValid) {
        return res.status(401).json({ message:'Key không hợp lệ hoặc đã hết hạn' });
      }
    }

    const total = buffet_price || 299000;

    await Table.findByIdAndUpdate(table_id, {
        is_buffet: true,
        status: 'Đang phục vụ'
    });

    const orderData = {
      tableId: table_id,
      userId: user_id || null,
      orderTime: new Date(),
      status: 'Chờ xác nhận',
      total: total,
      tableKey: table_key || null,
      buffetSessionId: buffet_session_id,
      isBuffet: true,
      buffetPackageId: buffet_package_id || null,
      buffetPackageName: buffet_package_name || null,
      paymentStatus: 'unpaid',
      items: [{
        foodId: null,
        quantity: 1,
        price: total,
        customName: buffet_package_name ? `${buffet_package_name} - Buffet` : 'Buffet'
      }]
    };

    const order = await Order.create(orderData);

    const safeOrder = order.toObject();
    safeOrder.id = safeOrder._id;
    res.status(201).json(safeOrder);

  } catch (e) {
    console.error(e);
    res.status(500).json({ message:'Lỗi khi tạo buffet order' });
  }
};

module.exports = {
  getBuffetPrice,
  createBuffetOrder
};
