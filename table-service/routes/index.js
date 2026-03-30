const express = require('express');
const path = require('path');
const { auth, serviceClient } = require('../../shared');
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
    const { tableDbQuery } = require('../controllers/tables');
    const result = await tableDbQuery(
      'UPDATE table_keys SET is_valid = @isValid OUTPUT INSERTED.* WHERE key_value = @key',
      [
        { name: 'key', type: db.sql.NVarChar(100), value: key },
        { name: 'isValid', type: db.sql.Bit, value: false },
      ],
    );

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy QR code' });
    }

    res.json({
      message: 'Đã vô hiệu hóa QR code',
      key: result.recordset[0],
    });
  } catch (error) {
    console.error('Error invalidating QR code:', error);
    res.status(500).json({ message: 'Lỗi khi vô hiệu hóa QR code' });
  }
});

router.put('/api/tables/:id/invalidate-key', auth.authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { tableDbQuery } = require('../controllers/tables');

    const tableResult = await tableDbQuery(
      'SELECT * FROM tables WHERE id = @id',
      [{ name: 'id', type: db.sql.Int, value: id }],
    );

    if (tableResult.recordset.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy bàn' });
    }

    const result = await tableDbQuery(
      'UPDATE table_keys SET is_valid = @isValid WHERE table_id = @tableId AND is_valid = @currentValid',
      [
        { name: 'tableId', type: db.sql.Int, value: id },
        { name: 'isValid', type: db.sql.Bit, value: false },
        { name: 'currentValid', type: db.sql.Bit, value: true },
      ],
    );

    await tableDbQuery(
      'UPDATE tables SET status = @status WHERE id = @id',
      [
        { name: 'id', type: db.sql.Int, value: id },
        { name: 'status', type: db.sql.NVarChar(50), value: 'Trống' },
      ],
    );

    res.json({
      message: 'Đã vô hiệu hóa tất cả QR code của bàn và đặt lại trạng thái bàn',
      table_id: id,
      invalidated_keys: result.rowsAffected[0],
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

    const { tableDbQuery } = require('../controllers/tables');
    const ORDER_DB = process.env.ORDER_DB || process.env.DB_DATABASE;

    const orderResult = await tableDbQuery(
      `
      SELECT table_id 
      FROM ${ORDER_DB}.dbo.orders
      WHERE id = @orderId
    `,
      [{ name: 'orderId', type: db.sql.Int, value: order_id }]
    );

    if (orderResult.recordset.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    const tableId = orderResult.recordset[0].table_id;

    await tableDbQuery(
      `
      UPDATE tables
      SET status = N'Trống', is_buffet = 0
      WHERE id = @tableId
    `,
      [{ name: 'tableId', type: db.sql.Int, value: tableId }]
    );

    await tableDbQuery(
      `
      UPDATE table_keys
      SET is_valid = 0
      WHERE table_id = @tableId
    `,
      [{ name: 'tableId', type: db.sql.Int, value: tableId }]
    );

    res.json({ success: true, table_id: tableId });
  } catch (err) {
    console.error('Lỗi reset bàn:', err);
    res.status(500).json({ message: 'Lỗi server khi reset bàn' });
  }
});

module.exports = router;

