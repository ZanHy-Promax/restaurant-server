const express = require('express');
const path = require('path');
const { auth, serviceClient } = require('../../shared');
const Table = require('../../shared/models/Table');
const TableKey = require('../../shared/models/TableKey');
const Order = require('../../shared/models/Order');
const tablesController = require('../controllers/tables');
const keysController = require('../controllers/keys');
const customerController = require('../controllers/customer');

const router = express.Router();

router.get('/order', customerController.validateOrderKey, (req, res) => {
  res.sendFile(path.join(__dirname, '../public', 'index.html'));
});

router.get('/payment/momo/return', (req, res) => {
  res.sendFile(path.join(__dirname, '../public', 'payment-return.html'));
});

router.get('/api/customer/table/:id', customerController.getTableInfo);
router.get('/api/customer/menu', customerController.getMenu);
router.get('/api/customer/buffet-menu', customerController.getBuffetMenu);
router.post('/api/customer/orders', customerController.createCustomerOrder);
router.post('/api/customer/buffet-orders', customerController.createBuffetOrder);
router.post('/api/customer/buffet-add-food', customerController.addBuffetFood);
router.get('/api/customer/orders/:table_id', customerController.getCustomerOrders);
router.post('/api/customer/orders/:id/request-payment', customerController.requestPayment);

router.get('/api/buffet-packages', async (req, res) => {
  try {
    // Gọi Menu Service trực tiếp, không qua API Gateway
    const response = await serviceClient.serviceHelpers.menu.getBuffetPackages();
    res.json(response.data);
  } catch (error) {
    console.error('Error fetching buffet packages:', error);
    res.status(500).json({ message: 'Lỗi khi lấy danh sách gói buffet' });
  }
});

router.get('/api/buffet-packages/:id', async (req, res) => {
  try {
    const { id } = req.params;
    // Gọi Menu Service trực tiếp, không qua API Gateway
    const response = await serviceClient.serviceHelpers.menu.getBuffetPackage(id);
    res.json(response.data);
  } catch (error) {
    console.error('Error fetching buffet package:', error);
    if (error.response && error.response.status === 404) {
      res.status(404).json({ message: 'Không tìm thấy gói buffet' });
    } else {
      res.status(500).json({ message: 'Lỗi khi lấy thông tin gói buffet' });
    }
  }
});

router.post('/api/customer/payments/cash', (req, res) => {
  return res.status(400).json({
    message: 'Khách không tự thanh toán. Vui lòng dùng nút "Yêu cầu thanh toán" để báo thu ngân.',
  });
});

router.post('/api/customer/payments/momo', (req, res) => {
  return res.status(400).json({
    message: 'Thanh toán qua khách đã bị khóa. Thu ngân sẽ tạo hóa đơn khi nhận yêu cầu thanh toán.',
  });
});

router.get('/api/tables', auth.authenticateToken, tablesController.getTables);
router.get('/api/tables/:id', auth.authenticateToken, tablesController.getTableById);
router.post('/api/tables', auth.authenticateToken, auth.authorizeRole([1]), tablesController.createTable);
router.put('/api/tables/:id', auth.authenticateToken, auth.authorizeRole([1, 2]), tablesController.updateTable);
router.delete('/api/tables/:id', auth.authenticateToken, auth.authorizeRole([1]), tablesController.deleteTable);

router.post('/api/tables/:id/static-qrcode', auth.authenticateToken, keysController.generateStaticQRCode);
router.post('/api/tables/:id/qrcode', keysController.generateDynamicQRCode);
router.post('/api/tables/:id/invalidate-keys', auth.authenticateToken, keysController.invalidateKeys);
router.get('/api/tables/:id/key-status', auth.authenticateToken, keysController.getKeyStatus);
router.get('/api/tables/:id/generate-access', keysController.generateAccessKey);
router.get('/api/tables/access/:key', keysController.accessTable);

router.post('/api/tables/invalidate/:key', auth.authenticateToken, async (req, res) => {
  try {
    const { key } = req.params;
    const updatedKey = await TableKey.findOneAndUpdate(
      { keyValue: key },
      { $set: { isValid: false } },
      { new: true },
    );

    if (!updatedKey) {
      return res.status(404).json({ message: 'Không tìm thấy QR code' });
    }

    res.json({
      message: 'Đã vô hiệu hóa QR code',
      key: updatedKey,
    });
  } catch (error) {
    console.error('Error invalidating QR code:', error);
    res.status(500).json({ message: 'Lỗi khi vô hiệu hóa QR code' });
  }
});

router.put('/api/tables/:id/invalidate-key', auth.authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const table = await Table.findById(id);
    if (!table) {
      return res.status(404).json({ message: 'Không tìm thấy bàn' });
    }

    const result = await TableKey.updateMany(
      { tableId: id, isValid: true },
      { $set: { isValid: false } },
    );

    table.status = 'Trống';
    table.is_buffet = false;
    await table.save();

    res.json({
      message: 'Đã vô hiệu hóa tất cả QR code của bàn và đặt lại trạng thái bàn',
      table_id: id,
      invalidated_keys: result.modifiedCount,
    });
  } catch (error) {
    console.error('Error invalidating table keys:', error);
    res.status(500).json({ message: 'Lỗi khi vô hiệu hóa key của bàn' });
  }
});

router.post('/api/tables/reset', auth.authenticateToken, async (req, res) => {
  try {
    const { order_id } = req.body;

    if (!order_id) {
      return res.status(400).json({ message: 'Thiếu order_id' });
    }

    const order = await Order.findById(order_id);
    if (!order) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    const tableId = order.tableId;

    await Table.findByIdAndUpdate(tableId, {
      status: 'Trống',
      is_buffet: false,
    });

    await TableKey.updateMany(
      { tableId },
      { $set: { isValid: false } },
    );

    res.json({ success: true, table_id: tableId });
  } catch (err) {
    console.error('Lỗi reset bàn:', err);
    res.status(500).json({ message: 'Lỗi server khi reset bàn' });
  }
});

module.exports = router;

