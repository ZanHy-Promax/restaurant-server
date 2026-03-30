require('dotenv').config({ path: '../.env' });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const multer = require('multer');
const routes = require('./routes');
const { cleanupUnusedImages, cleanupTempFiles, getStorageStats } = require('./services/cleanup');

const app = express();
const PORT = process.env.IMAGE_SERVICE_PORT || 3007;

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

app.use(morgan('dev'));
app.use(express.json());

app.use(routes);

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'File quá lớn. Kích thước tối đa là 5MB' });
    }
    return res.status(400).json({ message: err.message });
  }

  console.error(err.stack);
  res.status(500).json({ message: 'Đã xảy ra lỗi server', error: err.message });
});

const { db } = require('../shared');

db.connect().then(() => {
  console.log('🚀 Chạy dọn dẹp ảnh ngay khi khởi động...');
  cleanupUnusedImages();

  setInterval(() => {
    console.log('⏰ Chạy dọn dẹp ảnh định kỳ...');
    cleanupUnusedImages();
  }, 6 * 60 * 60 * 1000);

  setInterval(() => {
    cleanupTempFiles();
  }, 30 * 60 * 1000);

  app.listen(PORT, async () => {
    console.log(`Image Service đang chạy tại http://localhost:${PORT}`);
    console.log('🧹 Tính năng dọn dẹp ảnh tự động đã được kích hoạt:');
    console.log('   - Dọn dẹp ảnh không sử dụng: ngay khi khởi động + mỗi 6 giờ');
    console.log('   - Dọn dẹp file tạm thời: mỗi 30 phút');

    setTimeout(async () => {
      try {
        const stats = await getStorageStats();
        console.log('📊 Thống kê storage sau khi dọn dẹp:');
        console.log(`   - Ảnh món ăn: ${stats.foods.total} files (${stats.foods.used} đang dùng, ${stats.foods.unused} không dùng) - ${stats.foods.sizeMB} MB`);
        console.log(`   - Ảnh người dùng: ${stats.users.total} files (${stats.users.used} đang dùng, ${stats.users.unused} không dùng) - ${stats.users.sizeMB} MB`);
        console.log(`   - File tạm thời: ${stats.temp.total} files - ${stats.temp.sizeMB} MB`);
      } catch (error) {
        console.error('❌ Không thể lấy thống kê storage:', error.message);
      }
    }, 2000);
  });
}).catch(err => {
  console.error('❌ Lỗi DB ở image service:', err.message);
  process.exit(1);
});

