const Ingredient = require('../../shared/models/Ingredient');
const Food = require('../../shared/models/Food');

const safeIng = (ing) => {
  if (!ing) return null;
  const obj = ing.toObject ? ing.toObject() : { ...ing };
  obj.id = obj._id;
  return obj;
};

const getIngredients = async (req, res) => {
  try {
    const ingredients = await Ingredient.find().sort({ name: 1 });
    res.json(ingredients.map(safeIng));
  } catch (error) {
    console.error('Error fetching ingredients:', error);
    res.status(500).json({ message: 'Lỗi khi lấy danh sách nguyên liệu' });
  }
};

const getIngredientById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const ingredient = await Ingredient.findById(id);
    
    if (!ingredient) {
      return res.status(404).json({ message: 'Không tìm thấy nguyên liệu' });
    }
    
    res.json(safeIng(ingredient));
  } catch (error) {
    console.error('Error fetching ingredient:', error);
    res.status(500).json({ message: 'Lỗi khi lấy thông tin nguyên liệu' });
  }
};

const createIngredient = async (req, res) => {
  try {
    const { name, unit, quantity } = req.body;
    
    if (!name || !unit || quantity === undefined) {
      return res.status(400).json({ message: 'Tên, đơn vị và số lượng là bắt buộc' });
    }
    
    const ingredient = await Ingredient.create({ name, unit, quantity });
    
    res.status(201).json(safeIng(ingredient));
  } catch (error) {
    console.error('Error creating ingredient:', error);
    res.status(500).json({ message: 'Lỗi khi tạo nguyên liệu mới' });
  }
};

const updateIngredient = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, unit, quantity } = req.body;
    
    if (!name && !unit && quantity === undefined) {
      return res.status(400).json({ message: 'Cần cung cấp ít nhất một trường để cập nhật' });
    }
    
    const update = {};
    if (name) update.name = name;
    if (unit) update.unit = unit;
    if (quantity !== undefined) update.quantity = quantity;

    const ingredient = await Ingredient.findByIdAndUpdate(id, update, { new: true });
    
    if (!ingredient) {
      return res.status(404).json({ message: 'Không tìm thấy nguyên liệu' });
    }

    // Sync ingredientName and unit inside Foods that use this ingredient
    if (name || unit) {
        await Food.updateMany(
            { 'ingredients.ingredientId': id },
            { 
               $set: { 
                   'ingredients.$[elem].ingredientName': name || ingredient.name,
                   'ingredients.$[elem].unit': unit || ingredient.unit
               } 
            },
            { arrayFilters: [{ 'elem.ingredientId': id }] }
        );
    }
    
    res.json(safeIng(ingredient));
  } catch (error) {
    console.error('Error updating ingredient:', error);
    res.status(500).json({ message: 'Lỗi khi cập nhật thông tin nguyên liệu' });
  }
};

const deleteIngredient = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if ingredient is used in any foods
    const count = await Food.countDocuments({ 'ingredients.ingredientId': id });
    
    if (count > 0) {
      return res.status(400).json({ message: 'Không thể xóa nguyên liệu đang được sử dụng trong món ăn' });
    }
    
    const ingredient = await Ingredient.findByIdAndDelete(id);
    
    if (!ingredient) {
      return res.status(404).json({ message: 'Không tìm thấy nguyên liệu' });
    }
    
    res.json({ message: 'Đã xóa nguyên liệu thành công', ingredient: safeIng(ingredient) });
  } catch (error) {
    console.error('Error deleting ingredient:', error);
    res.status(500).json({ message: 'Lỗi khi xóa nguyên liệu' });
  }
};

const updateQuantity = async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, action } = req.body;
    
    if (amount === undefined || !action) {
      return res.status(400).json({ message: 'Số lượng và hành động là bắt buộc' });
    }
    
    if (action !== 'add' && action !== 'subtract') {
      return res.status(400).json({ message: 'Hành động phải là "add" hoặc "subtract"' });
    }
    
    const ingredient = await Ingredient.findById(id);
    
    if (!ingredient) {
      return res.status(404).json({ message: 'Không tìm thấy nguyên liệu' });
    }
    
    let newQuantity;
    if (action === 'add') {
      newQuantity = parseFloat(ingredient.quantity) + parseFloat(amount);
    } else {
      newQuantity = parseFloat(ingredient.quantity) - parseFloat(amount);
      
      if (newQuantity < 0) {
        return res.status(400).json({ message: 'Số lượng nguyên liệu không thể âm' });
      }
    }
    
    ingredient.quantity = newQuantity;
    await ingredient.save();
    
    res.json(safeIng(ingredient));
  } catch (error) {
    console.error('Error updating ingredient quantity:', error);
    res.status(500).json({ message: 'Lỗi khi cập nhật số lượng nguyên liệu' });
  }
};

const getLowStockIngredients = async (req, res) => {
  try {
    const ingredients = await Ingredient.find({ quantity: { $lt: 10 } }).sort({ quantity: 1 });
    res.json(ingredients.map(safeIng));
  } catch (error) {
    console.error('Error fetching low stock ingredients:', error);
    res.status(500).json({ message: 'Lỗi khi lấy danh sách nguyên liệu sắp hết' });
  }
};

module.exports = {
  getIngredients,
  getIngredientById,
  createIngredient,
  updateIngredient,
  deleteIngredient,
  updateQuantity,
  getLowStockIngredients
};
