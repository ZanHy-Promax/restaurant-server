const express = require('express');
const path = require('path');
const { auth } = require('../../shared');
const uploadController = require('../controllers/upload');
const { cleanupUnusedImages, cleanupTempFiles, getStorageStats } = require('../services/cleanup');

const router = express.Router();

router.use('/api/images', express.static(path.join(__dirname, '../uploads')));

router.post('/api/images/foods', uploadController.upload.single('image'), uploadController.uploadFoodImage);
router.post('/api/images/users', uploadController.upload.single('image'), uploadController.uploadUserImage);
router.delete('/api/images/foods/:filename', auth.authenticateToken, auth.authorizeRole([1, 2]), uploadController.deleteFoodImage);
router.delete('/api/images/users/:filename', auth.authenticateToken, uploadController.deleteUserImage);

router.post('/api/cleanup', auth.authenticateToken, auth.authorizeRole([1]), async (req, res) => {
  try {
    console.log(`🔧 Admin ${req.user.username} đã trigger dọn dẹp ảnh thủ công`);
    await cleanupUnusedImages();
    await cleanupTempFiles();
    res.json({
      message: 'Dọn dẹp ảnh hoàn thành',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Lỗi khi dọn dẹp ảnh:', error);
    res.status(500).json({
      message: 'Lỗi khi dọn dẹp ảnh',
      error: error.message
    });
  }
});

router.get('/api/storage/stats', auth.authenticateToken, auth.authorizeRole([1]), async (req, res) => {
  try {
    const stats = await getStorageStats();
    res.json(stats);
  } catch (error) {
    console.error('Lỗi khi lấy thống kê storage:', error);
    res.status(500).json({
      message: 'Lỗi khi lấy thống kê storage',
      error: error.message
    });
  }
});

router.get('/', (req, res) => {
  res.json({ message: 'Image Storage Service' });
});

module.exports = router;

