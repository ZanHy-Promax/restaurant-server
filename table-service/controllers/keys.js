const { v4: uuidv4 } = require('uuid');
const QRCode = require('qrcode');
const os = require('os');
const Table = require('../../shared/models/Table');
const TableKey = require('../../shared/models/TableKey');

const PORT = process.env.TABLE_SERVICE_PORT || 3011;

function getLocalIPAddress() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

const isValidActiveTableKey = async (tableId, keyValue) => {
  if (!tableId || !keyValue) {
    return false;
  }

  const keyResult = await TableKey.findOne({
    tableId: tableId,
    keyValue: keyValue,
    isValid: true,
    expiresAt: { $gt: new Date() }
  });

  return !!keyResult;
};

const generateStaticQRCode = async (req, res) => {
  try {
    const { id } = req.params;

    const table = await Table.findById(id);

    if (!table) {
      return res.status(404).json({ message: 'Không tìm thấy bàn' });
    }

    const localIP = getLocalIPAddress();
    const qrUrl = `http://${localIP}:${PORT}/api/tables/${id}/generate-access`;

    const qrCodeImage = await QRCode.toDataURL(qrUrl, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    });

    res.json({
      table_id: id,
      table_name: table.name,
      qr_code: qrCodeImage,
      url: qrUrl,
      type: 'static',
    });
  } catch (error) {
    console.error('Error generating static QR code:', error);
    res.status(500).json({ message: 'Lỗi khi tạo QR code tĩnh' });
  }
};

const generateDynamicQRCode = async (req, res) => {
  try {
    const { id } = req.params;

    const table = await Table.findById(id);

    if (!table) {
      return res.status(404).json({ message: 'Không tìm thấy bàn' });
    }

    const keyValue = uuidv4();
    const expiresAt = new Date();
    expiresAt.setTime(expiresAt.getTime() + 2 * 60 * 60 * 1000);

    try {
      await TableKey.create({
        tableId: id,
        keyValue: keyValue,
        expiresAt: expiresAt,
        isValid: true
      });
    } catch (error) {
      console.error('Lỗi khi lưu key:', error);
      throw error;
    }

    const localIP = getLocalIPAddress();
    const qrUrl = `http://${localIP}:${PORT}/api/tables/access/${keyValue}`;

    const qrCodeImage = await QRCode.toDataURL(qrUrl);

    res.json({
      table_id: id,
      key: keyValue,
      expires_at: expiresAt,
      qr_code: qrCodeImage,
      url: qrUrl,
      type: 'dynamic',
    });
  } catch (error) {
    console.error('Error generating QR code:', error);
    res.status(500).json({ message: 'Lỗi khi tạo QR code' });
  }
};

const invalidateKeys = async (req, res) => {
  try {
    const { id } = req.params;

    await TableKey.updateMany(
      { tableId: id, isValid: true },
      { $set: { isValid: false } }
    );

    const table = await Table.findByIdAndUpdate(
      id,
      { status: 'Trống', is_buffet: false },
      { new: true }
    );

    const tableObj = table ? table.toObject() : null;
    if (tableObj) tableObj.id = tableObj._id;

    res.json({
      message: 'Đã vô hiệu hóa key và reset trạng thái bàn',
      table: tableObj,
    });
  } catch (error) {
    console.error('Error invalidating keys:', error);
    res.status(500).json({ message: 'Lỗi khi vô hiệu hóa key' });
  }
};

const getKeyStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const table = await Table.findById(id);

    if (!table) {
      return res.status(404).json({ message: 'Không tìm thấy bàn' });
    }

    const validKeys = await TableKey.find({
      tableId: id,
      isValid: true
    }).sort({ createdAt: -1 });

    let hasValidKey = false;
    let keyInfo = null;

    if (validKeys.length > 0) {
      const latestKey = validKeys[0];
      const isCurrentlyValid = latestKey.expiresAt > new Date();
      hasValidKey = isCurrentlyValid;
      keyInfo = {
        key_value: latestKey.keyValue,
        created_at: latestKey.createdAt,
        expires_at: latestKey.expiresAt,
        is_currently_valid: isCurrentlyValid,
      };
    }

    res.json({
      table_id: id,
      table_name: table.name,
      table_status: table.status,
      has_valid_key: hasValidKey,
      can_generate_qr: !hasValidKey,
      key_info: keyInfo
    });
  } catch (error) {
    console.error('Error checking table key status:', error);
    res.status(500).json({ message: 'Lỗi khi kiểm tra trạng thái key' });
  }
};

const generateAccessKey = async (req, res) => {
  try {
    const { id } = req.params;

    const table = await Table.findById(id);

    if (!table) {
      return res.status(404).send(`
        <html>
          <head><title>Bàn không tồn tại</title></head>
          <body style="font-family: Arial; text-align: center; padding: 50px;">
            <h2>❌ Bàn không tồn tại</h2>
            <p>Vui lòng kiểm tra lại QR code.</p>
          </body>
        </html>
      `);
    }

    const existingKey = await TableKey.findOne({
      tableId: id,
      isValid: true,
      expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });

    if (existingKey) {
      const expiresAt = new Date(existingKey.expiresAt);
      const timeLeft = Math.max(
        0,
        Math.floor((expiresAt - new Date()) / (1000 * 60)),
      );

      return res.status(409).send(`
        <html>
          <head>
            <title>Bàn đang được sử dụng</title>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
              body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                margin: 0;
                padding: 20px;
                min-height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
              }
              .container {
                background: white;
                border-radius: 15px;
                padding: 40px;
                text-align: center;
                box-shadow: 0 10px 30px rgba(0,0,0,0.2);
                max-width: 400px;
                width: 100%;
              }
              .icon {
                font-size: 4em;
                margin-bottom: 20px;
                color: #ff6b6b;
              }
              h1 {
                color: #333;
                margin-bottom: 15px;
                font-size: 1.8em;
              }
              .message {
                color: #666;
                margin-bottom: 20px;
                line-height: 1.6;
              }
              .table-info {
                background: #f8f9fa;
                padding: 15px;
                border-radius: 8px;
                margin: 20px 0;
                border-left: 4px solid #ff6b6b;
              }
              .time-left {
                color: #e74c3c;
                font-weight: bold;
                font-size: 1.1em;
              }
              .btn {
                background: #667eea;
                color: white;
                padding: 12px 25px;
                border: none;
                border-radius: 8px;
                font-size: 1em;
                cursor: pointer;
                text-decoration: none;
                display: inline-block;
                margin-top: 15px;
                transition: background 0.3s;
              }
              .btn:hover {
                background: #5a6fd8;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="icon">🚫</div>
              <h1>Bàn đang được sử dụng</h1>
              <div class="message">
                Xin lỗi, <strong>${table.name}</strong> hiện đang có khách sử dụng.
              </div>
              <div class="table-info">
                <div><strong>Trạng thái:</strong> Đang phục vụ</div>
                <div class="time-left">Thời gian còn lại: ${timeLeft} phút</div>
              </div>
              <div class="message">
                Vui lòng chọn bàn khác hoặc liên hệ nhân viên để được hỗ trợ.
              </div>
              <button class="btn" onclick="window.history.back()">← Quay lại</button>
            </div>
          </body>
        </html>
      `);
    }

    await TableKey.updateMany(
      { tableId: id, isValid: true },
      { $set: { isValid: false } }
    );

    const keyValue = uuidv4();
    const expiresAt = new Date();
    expiresAt.setTime(expiresAt.getTime() + 2 * 60 * 60 * 1000);

    try {
      await TableKey.create({
        tableId: id,
        keyValue: keyValue,
        expiresAt: expiresAt,
        isValid: true
      });
    } catch (error) {
      console.error('Lỗi khi lưu key:', error);
      throw error;
    }

    if (table.status === 'Trống') {
      table.status = 'Đang phục vụ';
      await table.save();
    }

    const localIP = getLocalIPAddress();
    const orderUrl = `http://${localIP}:${PORT}/order?table_id=${id}&key=${keyValue}`;
    res.redirect(orderUrl);
  } catch (error) {
    console.error('Error generating access key:', error);
    res.status(500).send(`
      <html>
        <head><title>Lỗi hệ thống</title></head>
        <body style="font-family: Arial; text-align: center; padding: 50px;">
          <h2>❌ Lỗi hệ thống</h2>
          <p>Vui lòng thử lại sau.</p>
        </body>
      </html>
    `);
  }
};

const accessTable = async (req, res) => {
  try {
    const { key } = req.params;

    const tableKey = await TableKey.findOne({
      keyValue: key,
      isValid: true
    }).populate('tableId');

    if (!tableKey || !tableKey.tableId) {
      return res.status(404).send(`
        <html>
          <head><title>QR Code không hợp lệ</title></head>
          <body style="font-family: Arial; text-align: center; padding: 50px;">
            <h2>❌ QR Code không hợp lệ hoặc đã hết hạn</h2>
            <p>Vui lòng yêu cầu nhân viên tạo QR code mới.</p>
          </body>
        </html>
      `);
    }

    const table = tableKey.tableId;

    if (table.status === 'Trống') {
      table.status = 'Đang phục vụ';
      await table.save();
    }

    const localIP = getLocalIPAddress();
    const orderUrl = `http://${localIP}:${PORT}/order?table_id=${table._id}&key=${key}`;
    res.redirect(orderUrl);
  } catch (error) {
    console.error('Error accessing table with QR code:', error);
    res.status(500).send(`
      <html>
        <head><title>Lỗi hệ thống</title></head>
        <body style="font-family: Arial; text-align: center; padding: 50px;">
          <h2>❌ Lỗi hệ thống</h2>
          <p>Vui lòng thử lại sau.</p>
        </body>
      </html>
    `);
  }
};

module.exports = {
  isValidActiveTableKey,
  generateStaticQRCode,
  generateDynamicQRCode,
  invalidateKeys,
  getKeyStatus,
  generateAccessKey,
  accessTable
};
