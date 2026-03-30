const path = require('path');
const fs = require('fs');

const Food = require('../../shared/models/Food');
const User = require('../../shared/models/User');

async function cleanupUnusedImages() {
  try {
    console.log('🧹 Bắt đầu dọn dẹp ảnh không sử dụng...');

    const foodsDir = path.join(__dirname, '../uploads/foods');
    const usersDir = path.join(__dirname, '../uploads/users');

    await cleanupFoodImages(foodsDir);
    await cleanupUserImages(usersDir);

    console.log('✅ Hoàn thành dọn dẹp ảnh không sử dụng');
  } catch (error) {
    console.error('❌ Lỗi khi dọn dẹp ảnh:', error);
  }
}

async function cleanupFoodImages(foodsDir) {
  try {
    if (!fs.existsSync(foodsDir)) {
      console.log('📁 Thư mục foods không tồn tại');
      return;
    }

    const files = fs.readdirSync(foodsDir).filter(file => {
      const ext = path.extname(file).toLowerCase();
      return ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext);
    });

    if (files.length === 0) {
      console.log('📁 Không có file ảnh nào trong thư mục foods');
      return;
    }

    console.log(`📊 Tìm thấy ${files.length} file ảnh trong thư mục foods`);

    const usedImagesRaw = await Food.find({ image_url: { $ne: null } }).distinct('image_url');
    
    const usedFilenames = usedImagesRaw
       .filter(url => url && url.includes('/api/images/foods/'))
       .map(url => path.basename(url));

    console.log(`🔗 Tìm thấy ${usedFilenames.length} ảnh đang được sử dụng trong database`);

    const unusedFiles = files.filter(file => !usedFilenames.includes(file));

    if (unusedFiles.length === 0) {
      console.log('✅ Không có ảnh món ăn nào cần dọn dẹp');
      return;
    }

    console.log(`🗑️ Tìm thấy ${unusedFiles.length} ảnh món ăn không sử dụng:`);

    let deletedCount = 0;
    for (const file of unusedFiles) {
      try {
        const filePath = path.join(foodsDir, file);
        fs.unlinkSync(filePath);
        console.log(`   ❌ Đã xóa: ${file}`);
        deletedCount++;
      } catch (error) {
        console.error(`   ⚠️ Không thể xóa ${file}:`, error.message);
      }
    }

    console.log(`✅ Đã xóa ${deletedCount}/${unusedFiles.length} ảnh món ăn không sử dụng`);
  } catch (error) {
    console.error('❌ Lỗi khi dọn dẹp ảnh món ăn:', error);
  }
}

async function cleanupUserImages(usersDir) {
  try {
    if (!fs.existsSync(usersDir)) {
      console.log('📁 Thư mục users không tồn tại');
      return;
    }

    const files = fs.readdirSync(usersDir).filter(file => {
      const ext = path.extname(file).toLowerCase();
      return ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext);
    });

    if (files.length === 0) {
      console.log('📁 Không có file ảnh nào trong thư mục users');
      return;
    }

    console.log(`📊 Tìm thấy ${files.length} file ảnh trong thư mục users`);

    const usedImagesRaw = await User.find({ avatar_url: { $ne: null } }).distinct('avatar_url');

    const usedFilenames = usedImagesRaw
       .filter(url => url && url.includes('/api/images/users/'))
       .map(url => path.basename(url));

    console.log(`🔗 Tìm thấy ${usedFilenames.length} ảnh đang được sử dụng trong database`);

    const unusedFiles = files.filter(file => !usedFilenames.includes(file));

    if (unusedFiles.length === 0) {
      console.log('✅ Không có ảnh người dùng nào cần dọn dẹp');
      return;
    }

    console.log(`🗑️ Tìm thấy ${unusedFiles.length} ảnh người dùng không sử dụng:`);

    let deletedCount = 0;
    for (const file of unusedFiles) {
      try {
        const filePath = path.join(usersDir, file);
        fs.unlinkSync(filePath);
        console.log(`   ❌ Đã xóa: ${file}`);
        deletedCount++;
      } catch (error) {
        console.error(`   ⚠️ Không thể xóa ${file}:`, error.message);
      }
    }

    console.log(`✅ Đã xóa ${deletedCount}/${unusedFiles.length} ảnh người dùng không sử dụng`);
  } catch (error) {
    console.error('❌ Lỗi khi dọn dẹp ảnh người dùng:', error);
  }
}

async function cleanupTempFiles() {
  try {
    const tempDir = path.join(__dirname, '../uploads/temp');

    if (!fs.existsSync(tempDir)) {
      return;
    }

    const files = fs.readdirSync(tempDir);
    const now = Date.now();
    const oneHourAgo = now - (60 * 60 * 1000);

    let deletedCount = 0;

    for (const file of files) {
      try {
        const filePath = path.join(tempDir, file);
        const stats = fs.statSync(filePath);

        if (stats.mtime.getTime() < oneHourAgo) {
          fs.unlinkSync(filePath);
          console.log(`🗑️ Đã xóa file tạm thời cũ: ${file}`);
          deletedCount++;
        }
      } catch (error) {
        console.error(`⚠️ Không thể xóa file tạm thời ${file}:`, error.message);
      }
    }

    if (deletedCount > 0) {
      console.log(`✅ Đã dọn dẹp ${deletedCount} file tạm thời cũ`);
    }
  } catch (error) {
    console.error('❌ Lỗi khi dọn dẹp file tạm thời:', error);
  }
}

async function getStorageStats() {
  const stats = {
    foods: { total: 0, used: 0, unused: 0, size: 0 },
    users: { total: 0, used: 0, unused: 0, size: 0 },
    temp: { total: 0, size: 0 },
    timestamp: new Date().toISOString()
  };

  try {
    const foodsDir = path.join(__dirname, '../uploads/foods');
    if (fs.existsSync(foodsDir)) {
      const foodFiles = fs.readdirSync(foodsDir).filter(file => {
        const ext = path.extname(file).toLowerCase();
        return ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext);
      });

      stats.foods.total = foodFiles.length;

      for (const file of foodFiles) {
        const filePath = path.join(foodsDir, file);
        const fileStats = fs.statSync(filePath);
        stats.foods.size += fileStats.size;
      }

      const usedFoodImages = await Food.find({ image_url: { $ne: null } }).distinct('image_url');
      const filteredFoodImages = usedFoodImages.filter(url => url && url.includes('/api/images/foods/'));
      stats.foods.used = filteredFoodImages.length;
      stats.foods.unused = stats.foods.total - stats.foods.used;
    }

    const usersDir = path.join(__dirname, '../uploads/users');
    if (fs.existsSync(usersDir)) {
      const userFiles = fs.readdirSync(usersDir).filter(file => {
        const ext = path.extname(file).toLowerCase();
        return ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext);
      });

      stats.users.total = userFiles.length;

      for (const file of userFiles) {
        const filePath = path.join(usersDir, file);
        const fileStats = fs.statSync(filePath);
        stats.users.size += fileStats.size;
      }

      const usedUserImages = await User.find({ avatar_url: { $ne: null } }).distinct('avatar_url');
      const filteredUserImages = usedUserImages.filter(url => url && url.includes('/api/images/users/'));
      stats.users.used = filteredUserImages.length;
      stats.users.unused = stats.users.total - stats.users.used;
    }

    const tempDir = path.join(__dirname, '../uploads/temp');
    if (fs.existsSync(tempDir)) {
      const tempFiles = fs.readdirSync(tempDir);
      stats.temp.total = tempFiles.length;

      for (const file of tempFiles) {
        const filePath = path.join(tempDir, file);
        const fileStats = fs.statSync(filePath);
        stats.temp.size += fileStats.size;
      }
    }

    stats.foods.sizeMB = Math.round(stats.foods.size / 1024 / 1024 * 100) / 100;
    stats.users.sizeMB = Math.round(stats.users.size / 1024 / 1024 * 100) / 100;
    stats.temp.sizeMB = Math.round(stats.temp.size / 1024 / 1024 * 100) / 100;

  } catch (error) {
    console.error('Lỗi khi tính thống kê storage:', error);
  }

  return stats;
}

module.exports = {
  cleanupUnusedImages,
  cleanupFoodImages,
  cleanupUserImages,
  cleanupTempFiles,
  getStorageStats
};
