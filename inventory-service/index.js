require('dotenv').config({ path: '../.env' });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const routes = require('./routes');
const { db } = require('../shared');

const app = express();
const PORT = process.env.INVENTORY_SERVICE_PORT || 3006;

app.use(cors());
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());

// Middleware để đảm bảo tất cả JSON responses có charset=utf-8
app.use((req, res, next) => {
  const originalJson = res.json;
  res.json = function(data) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return originalJson.call(this, data);
  };
  next();
});

app.use(routes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Đã xảy ra lỗi server' });
});

db.connect().then(() => {
  app.listen(PORT, () => {
    console.log(`Inventory Service đang chạy tại http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('❌ Không thể kết nối MongoDB, inventory-service không khởi động:', err.message);
  process.exit(1);
});

