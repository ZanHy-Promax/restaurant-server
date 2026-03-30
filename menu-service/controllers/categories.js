const Category = require('../../shared/models/Category');
const Food = require('../../shared/models/Food');

const safeCat = (cat) => {
  if (!cat) return null;
  const obj = cat.toObject ? cat.toObject() : { ...cat };
  obj.id = obj._id;
  return obj;
};

const getCategories = async (req, res) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.json(categories.map(safeCat));
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ message: 'Lỗi khi lấy danh sách danh mục' });
  }
};

const getCategoryById = async (req, res) => {
  try {
    const { id } = req.params;
    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({ message: 'Không tìm thấy danh mục' });
    }

    res.json(safeCat(category));
  } catch (error) {
    console.error('Error fetching category:', error);
    res.status(500).json({ message: 'Lỗi khi lấy thông tin danh mục' });
  }
};

const createCategory = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Tên danh mục là bắt buộc' });
    }

    const category = await Category.create({ name });

    res.status(201).json(safeCat(category));
  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({ message: 'Lỗi khi tạo danh mục mới' });
  }
};

const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Tên danh mục là bắt buộc' });
    }
    
    // Allow partial update based on original logic although it only checks name.
    const category = await Category.findByIdAndUpdate(id, { name }, { new: true });

    if (!category) {
      return res.status(404).json({ message: 'Không tìm thấy danh mục' });
    }

    // Update snapshot in Food collection
    await Food.updateMany(
      { category_id: id },
      { $set: { category_name: name } }
    );

    res.json(safeCat(category));
  } catch (error) {
    console.error('Error updating category:', error);
    res.status(500).json({ message: 'Lỗi khi cập nhật thông tin danh mục' });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const foodCount = await Food.countDocuments({ category_id: id });

    if (foodCount > 0) {
      return res.status(400).json({ message: 'Không thể xóa danh mục có món ăn' });
    }

    const category = await Category.findByIdAndDelete(id);

    if (!category) {
      return res.status(404).json({ message: 'Không tìm thấy danh mục' });
    }

    res.json({ message: 'Đã xóa danh mục thành công', category: safeCat(category) });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({ message: 'Lỗi khi xóa danh mục' });
  }
};

module.exports = {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
};
