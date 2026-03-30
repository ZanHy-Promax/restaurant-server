const Food = require('../../shared/models/Food');
const Category = require('../../shared/models/Category');
const Ingredient = require('../../shared/models/Ingredient');
const KitchenQueue = require('../../shared/models/KitchenQueue');
const Order = require('../../shared/models/Order');

const safeFood = (food) => {
  if (!food) return null;
  const obj = food.toObject ? food.toObject() : { ...food };
  obj.id = obj._id;
  // Make sure ingredients have id and ingredient_id to match front-end
  if (obj.ingredients) {
      obj.ingredients = obj.ingredients.map(ing => ({
          id: ing.ingredientId || ing._id,
          ingredient_id: ing.ingredientId,
          name: ing.ingredientName,
          unit: ing.unit,
          amount: ing.amount
      }));
  }
  return obj;
};

const getFoods = async (req, res) => {
  try {
    const { category_id } = req.query;

    const query = {};
    if (category_id && category_id !== 'null') {
      try {
        query.category_id = category_id;
      } catch (e) {
        // invalid ObjectId handled by returning empty or 400, but we just pass it to mongoose
      }
    }

    const foods = await Food.find(query).sort({ name: 1 });
    res.json(foods.map(safeFood));
  } catch (error) {
    console.error('Error fetching foods:', error);
    res.status(500).json({ message: 'Lỗi khi lấy danh sách món ăn' });
  }
};

const getFoodById = async (req, res) => {
  try {
    const { id } = req.params;

    const food = await Food.findById(id);

    if (!food) {
      return res.status(404).json({ message: 'Không tìm thấy món ăn' });
    }

    res.json(safeFood(food));
  } catch (error) {
    console.error('Error fetching food:', error);
    res.status(500).json({ message: 'Lỗi khi lấy thông tin món ăn' });
  }
};

const createFood = async (req, res) => {
  try {
    const { name, price, image_url, category_id, ingredients } = req.body;

    if (!name || !price) {
      return res.status(400).json({ message: 'Tên và giá món ăn là bắt buộc' });
    }

    let category_name = null;
    let actualCategoryId = null;
    if (category_id && category_id !== 'null') {
      const cat = await Category.findById(category_id);
      if (cat) {
        category_name = cat.name;
        actualCategoryId = cat._id;
      }
    }

    const embeddedIngredients = [];
    if (ingredients && ingredients.length > 0) {
      for (const item of ingredients) {
        const ing = await Ingredient.findById(item.id || item.ingredient_id);
        if (ing) {
            embeddedIngredients.push({
                ingredientId: ing._id,
                ingredientName: ing.name,
                unit: ing.unit,
                amount: item.amount
            });
        }
      }
    }

    const food = await Food.create({
        name, price, image_url, category_id: actualCategoryId, category_name, ingredients: embeddedIngredients
    });

    res.status(201).json(safeFood(food));
  } catch (error) {
    console.error('Error creating food:', error);
    res.status(500).json({ message: 'Lỗi khi tạo món ăn mới' });
  }
};

const updateFood = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, price, image_url, category_id, ingredients } = req.body;

    if (!name && !price && image_url === undefined && category_id === undefined && !ingredients) {
      return res.status(400).json({ message: 'Cần cung cấp ít nhất một trường để cập nhật' });
    }

    const food = await Food.findById(id);
    if (!food) {
      return res.status(404).json({ message: 'Không tìm thấy món ăn' });
    }

    if (name !== undefined) food.name = name;
    if (price !== undefined) food.price = price;
    if (image_url !== undefined) food.image_url = image_url;
    
    if (category_id !== undefined) {
      if (category_id && category_id !== 'null') {
        food.category_id = category_id;
        const cat = await Category.findById(category_id);
        if (cat) food.category_name = cat.name;
      } else {
        food.category_id = null;
        food.category_name = null;
      }
    }

    if (ingredients !== undefined) {
      const embeddedIngredients = [];
      if (ingredients && ingredients.length > 0) {
        for (const item of ingredients) {
          const ing = await Ingredient.findById(item.id || item.ingredient_id);
          if (ing) {
              embeddedIngredients.push({
                  ingredientId: ing._id,
                  ingredientName: ing.name,
                  unit: ing.unit,
                  amount: item.amount
              });
          }
        }
      }
      food.ingredients = embeddedIngredients;
    }

    await food.save();

    res.json(safeFood(food));
  } catch (error) {
    console.error('Error updating food:', error);
    res.status(500).json({ message: 'Lỗi khi cập nhật thông tin món ăn' });
  }
};

const deleteFood = async (req, res) => {
  try {
    const { id } = req.params;
    const force = req.query.force === 'true';

    // We need to check if food is used in orders.
    // Order structure: items.foodId
    const orderCount = await Order.countDocuments({ 'items.foodId': id });

    if (orderCount > 0 && !force) {
      return res.status(400).json({
        message: 'Không thể xóa món ăn đã có trong đơn hàng',
        canForceDelete: true
      });
    }

    const food = await Food.findById(id);

    if (!food) {
      return res.status(404).json({ message: 'Không tìm thấy món ăn' });
    }

    if (force) {
      await KitchenQueue.deleteMany({ foodId: id });
    } else if (orderCount > 0) {
      return res.status(400).json({
        message: 'Không thể xóa món ăn đã có trong đơn hàng',
        canForceDelete: true
      });
    }

    await Food.findByIdAndDelete(id);

    res.json({ message: 'Đã xóa món ăn thành công', food: safeFood(food) });
  } catch (error) {
    console.error('Error deleting food:', error);
    res.status(500).json({ message: 'Lỗi khi xóa món ăn' });
  }
};

module.exports = {
  getFoods,
  getFoodById,
  createFood,
  updateFood,
  deleteFood
};
