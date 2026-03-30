const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const sharp = require('sharp');
const { db } = require('../../shared');

const MENU_DB = process.env.MENU_DB || process.env.DB_DATABASE;
const USER_DB = process.env.USER_DB || process.env.DB_DATABASE;

const menuDbQuery = (query, params = []) => db.executeQuery(query, params, { database: MENU_DB });
const userDbQuery = (query, params = []) => db.executeQuery(query, params, { database: USER_DB });

const uploadDirs = [
  path.join(__dirname, '../uploads'),
  path.join(__dirname, '../uploads/foods'),
  path.join(__dirname, '../uploads/users'),
  path.join(__dirname, '../uploads/temp')
];

uploadDirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../uploads/temp'));
  },
  filename: function (req, file, cb) {
    const uniqueFilename = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueFilename);
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ chấp nhận file hình ảnh!'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: fileFilter
});

const uploadFoodImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Không có file được tải lên' });
    }

    const tempPath = req.file.path;
    const targetDir = path.join(__dirname, '../uploads/foods');
    const filename = req.file.filename;
    const targetPath = path.join(targetDir, filename);

    await sharp(tempPath)
      .resize(800)
      .jpeg({ quality: 80 })
      .toFile(targetPath);

    fs.unlinkSync(tempPath);

    const imageUrl = `/api/images/foods/${filename}`;
    res.status(201).json({ url: imageUrl });
  } catch (error) {
    console.error('Lỗi khi tải lên hình ảnh món ăn:', error);
    res.status(500).json({ message: 'Lỗi khi tải lên hình ảnh món ăn', error: error.message });
  }
};

const uploadUserImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Không có file được tải lên' });
    }

    const tempPath = req.file.path;
    const targetDir = path.join(__dirname, '../uploads/users');
    const filename = req.file.filename;
    const targetPath = path.join(targetDir, filename);

    await sharp(tempPath)
      .resize(400)
      .jpeg({ quality: 80 })
      .toFile(targetPath);

    fs.unlinkSync(tempPath);

    const imageUrl = `/api/images/users/${filename}`;
    res.status(201).json({ url: imageUrl });
  } catch (error) {
    console.error('Lỗi khi tải lên hình ảnh người dùng:', error);
    res.status(500).json({ message: 'Lỗi khi tải lên hình ảnh người dùng', error: error.message });
  }
};

const deleteFoodImage = async (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(__dirname, '../uploads/foods', filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'Không tìm thấy hình ảnh' });
    }

    fs.unlinkSync(filePath);
    res.status(200).json({ message: 'Xóa hình ảnh thành công' });
  } catch (error) {
    console.error('Lỗi khi xóa hình ảnh món ăn:', error);
    res.status(500).json({ message: 'Lỗi khi xóa hình ảnh món ăn', error: error.message });
  }
};

const deleteUserImage = async (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(__dirname, '../uploads/users', filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'Không tìm thấy hình ảnh' });
    }

    if (req.user.role_id !== 1 && !filename.includes(req.user.id)) {
      return res.status(403).json({ message: 'Không có quyền xóa hình ảnh này' });
    }

    fs.unlinkSync(filePath);
    res.status(200).json({ message: 'Xóa hình ảnh thành công' });
  } catch (error) {
    console.error('Lỗi khi xóa hình ảnh người dùng:', error);
    res.status(500).json({ message: 'Lỗi khi xóa hình ảnh người dùng', error: error.message });
  }
};

module.exports = {
  upload,
  uploadFoodImage,
  uploadUserImage,
  deleteFoodImage,
  deleteUserImage
};

