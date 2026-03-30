const { serviceClient } = require('../../shared');
const Table = require('../../shared/models/Table');
const TableKey = require('../../shared/models/TableKey');
const Order = require('../../shared/models/Order');
const Category = require('../../shared/models/Category');
const Food = require('../../shared/models/Food');

const findValidTableKey = async (tableId, keyValue) => {
  if (!tableId || !keyValue) {
    return null;
  }

  return TableKey.findOne({
    tableId,
    keyValue,
    isValid: true,
    expiresAt: { $gt: new Date() },
  }).populate('tableId', 'name');
};

const mapOrderForCustomer = (order, tableName) => {
  const orderObj = order.toObject ? order.toObject() : { ...order };
  const details = (orderObj.items || []).map((item) => ({
    ...item,
    id: item._id,
    order_id: orderObj._id,
    food_id: item.foodId,
    food_name: item.foodNameSnapshot || item.customName || 'N/A',
    food_image: item.foodImageSnapshot || null,
  }));

  return {
    ...orderObj,
    id: orderObj._id,
    table_id: orderObj.tableId,
    user_id: orderObj.userId,
    table_key: orderObj.tableKey || null,
    table_name: tableName || null,
    is_buffet: !!orderObj.isBuffet,
    payment_status: orderObj.paymentStatus || 'unpaid',
    buffet_session_id: orderObj.buffetSessionId || null,
    buffet_package_id: orderObj.buffetPackageId || null,
    buffet_package_name: orderObj.buffetPackageName || null,
    order_time: orderObj.orderTime,
    details,
    items: details,
  };
};

const validateOrderKey = async (req, res, next) => {
  try {
    const { table_id, key } = req.query;

    if (!table_id) {
      return res.status(400).send(`
        <html>
          <head><title>Lỗi</title></head>
          <body style="font-family: Arial; text-align: center; padding: 50px;">
            <h2>❌ Thiếu thông tin bàn</h2>
            <p>Vui lòng quét lại mã QR để truy cập.</p>
          </body>
        </html>
      `);
    }

    if (!key) {
      return res.status(400).send(`
        <html>
          <head><title>Lỗi</title></head>
          <body style="font-family: Arial; text-align: center; padding: 50px;">
            <h2>❌ Thiếu mã truy cập</h2>
            <p>Vui lòng quét lại mã QR để truy cập.</p>
          </body>
        </html>
      `);
    }

    const tableKey = await findValidTableKey(table_id, key);

    if (!tableKey || !tableKey.tableId) {
      return res.status(403).send(`
        <html>
          <head><title>Mã truy cập không hợp lệ</title></head>
          <body style="font-family: Arial; text-align: center; padding: 50px;">
            <h2>🚫 Mã truy cập không hợp lệ hoặc đã hết hạn</h2>
            <p>Vui lòng quét lại mã QR để tiếp tục đặt món.</p>
          </body>
        </html>
      `);
    }

    req.tableKey = {
      id: tableKey._id,
      table_id: tableKey.tableId._id,
      table_name: tableKey.tableId.name,
      key_value: tableKey.keyValue,
      created_at: tableKey.createdAt,
      expires_at: tableKey.expiresAt,
      is_valid: tableKey.isValid,
    };

    next();
  } catch (error) {
    console.error('Error validating order key:', error);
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

const getTableInfo = async (req, res) => {
  try {
    const { id } = req.params;
    const table = await Table.findById(id);

    if (!table) {
      return res.status(404).json({ message: 'Không tìm thấy bàn' });
    }

    const tableObj = table.toObject();
    res.json({
      ...tableObj,
      id: tableObj._id,
      table_type: tableObj.is_buffet ? 'Bàn Buffet' : 'Bàn Thường',
    });
  } catch (error) {
    console.error('Error fetching table info:', error);
    res.status(500).json({ message: 'Lỗi khi lấy thông tin bàn' });
  }
};

const getMenu = async (req, res) => {
  try {
    const [categories, foods] = await Promise.all([
      Category.find().sort({ name: 1 }),
      Food.find().sort({ category_name: 1, name: 1 }),
    ]);

    const menu = categories.map((category) => {
      const categoryObj = category.toObject();
      return {
        ...categoryObj,
        id: categoryObj._id,
        foods: foods
          .filter((food) => String(food.category_id || '') === String(category._id))
          .map((food) => {
            const foodObj = food.toObject();
            return { ...foodObj, id: foodObj._id };
          }),
      };
    });

    res.json(menu);
  } catch (error) {
    console.error('Error fetching menu:', error);
    res.status(500).json({ message: 'Lỗi khi lấy menu' });
  }
};

const getBuffetMenu = async (req, res) => {
  try {
    const [categories, foods] = await Promise.all([
      Category.find().sort({ is_drink: 1, name: 1 }),
      Food.find().sort({ category_name: 1, name: 1 }),
    ]);

    const mapCategoryWithFoods = (category) => {
      const categoryObj = category.toObject();
      return {
        ...categoryObj,
        id: categoryObj._id,
        foods: foods
          .filter((food) => String(food.category_id || '') === String(category._id))
          .map((food) => {
            const foodObj = food.toObject();
            return { ...foodObj, id: foodObj._id };
          }),
      };
    };

    res.json({
      foods: categories.filter((cat) => !cat.is_drink).map(mapCategoryWithFoods),
      drinks: categories.filter((cat) => !!cat.is_drink).map(mapCategoryWithFoods),
    });
  } catch (error) {
    console.error('Error fetching buffet menu:', error);
    res.status(500).json({ message: 'Lỗi khi lấy menu buffet' });
  }
};

const createCustomerOrder = async (req, res) => {
  try {
    const { table_id, items, table_key, is_buffet, buffet_price } = req.body;

    if (!table_id || !items || items.length === 0) {
      return res.status(400).json({ message: 'Thiếu thông tin bàn hoặc món ăn' });
    }

    if (!table_key) {
      return res.status(400).json({ message: 'Thiếu table_key' });
    }

    const { isValidActiveTableKey } = require('./keys');
    const keyValid = await isValidActiveTableKey(table_id, table_key);
    if (!keyValid) {
      return res.status(403).json({ message: 'Table key không hợp lệ hoặc đã hết hạn' });
    }

    const orderResponse = await serviceClient.serviceHelpers.order.createOrder({
      table_id,
      items,
      table_key,
      user_id: null,
      is_buffet,
      buffet_price,
    });

    if (req.io) {
      req.io.to(`table_${table_id}`).emit('order_created', {
        order: orderResponse.data,
        message: 'Đơn hàng của bạn đã được gửi đến nhà bếp!',
      });
    }

    res.json(orderResponse.data);
  } catch (error) {
    console.error('Error creating customer order:', error);
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else {
      res.status(500).json({ message: 'Lỗi khi tạo đơn hàng' });
    }
  }
};

const createBuffetOrder = async (req, res) => {
  try {
    const {
      table_id,
      table_key,
      free_drink_id,
      buffet_price,
      buffet_package_id,
      buffet_package_name,
    } = req.body;

    if (!table_id) {
      return res.status(400).json({ message: 'Thiếu thông tin bàn' });
    }

    if (!table_key) {
      return res.status(400).json({ message: 'Thiếu table_key' });
    }

    const { isValidActiveTableKey } = require('./keys');
    const keyValid = await isValidActiveTableKey(table_id, table_key);
    if (!keyValid) {
      return res.status(403).json({ message: 'Table key không hợp lệ hoặc đã hết hạn' });
    }

    const buffetSessionId = `buffet_${table_id}_${Date.now()}`;

    const orderResponse = await serviceClient.serviceHelpers.order.createBuffetOrder({
      table_id,
      table_key,
      free_drink_id: free_drink_id || null,
      buffet_price,
      buffet_session_id: buffetSessionId,
      buffet_package_id,
      buffet_package_name,
      user_id: null,
    });

    if (req.io) {
      req.io.to(`table_${table_id}`).emit('buffet_order_created', {
        order: orderResponse.data,
        message: 'Đặt buffet thành công! Bạn có thể gọi thêm món ăn.',
      });
    }

    res.json(orderResponse.data);
  } catch (error) {
    console.error('Error creating buffet order:', error);
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else {
      res.status(500).json({ message: 'Lỗi khi tạo đơn hàng buffet' });
    }
  }
};

const addBuffetFood = async (req, res) => {
  try {
    const { table_id, table_key, items } = req.body;

    if (!table_id || !items || items.length === 0) {
      return res.status(400).json({ message: 'Thiếu thông tin bàn hoặc món ăn' });
    }

    if (!table_key) {
      return res.status(400).json({ message: 'Thiếu table_key' });
    }

    const { isValidActiveTableKey } = require('./keys');
    const keyValid = await isValidActiveTableKey(table_id, table_key);
    if (!keyValid) {
      return res.status(403).json({ message: 'Table key không hợp lệ hoặc đã hết hạn' });
    }

    const orderResponse = await serviceClient.serviceHelpers.order.addBuffetFood({
      table_id,
      table_key,
      items,
    });

    if (req.io) {
      req.io.to(`table_${table_id}`).emit('buffet_food_added', {
        order: orderResponse.data,
        message: 'Đã thêm món ăn vào buffet!',
      });
    }

    res.json(orderResponse.data);
  } catch (error) {
    console.error('Error adding food to buffet:', error);
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else {
      res.status(500).json({ message: 'Lỗi khi thêm món ăn cho buffet' });
    }
  }
};

const getCustomerOrders = async (req, res) => {
  try {
    const { table_id } = req.params;
    const { key } = req.query;

    if (!key) {
      return res.json(null);
    }

    const tableKey = await findValidTableKey(table_id, key);
    if (!tableKey || !tableKey.tableId) {
      return res.json(null);
    }

    const orders = await Order.find({
      tableId: table_id,
      tableKey: key,
      status: { $ne: 'Đã thanh toán' },
      paymentStatus: { $ne: 'paid' },
    }).sort({ orderTime: 1 });

    if (orders.length === 0) {
      return res.json(null);
    }

    const mappedOrders = orders.map((order) =>
      mapOrderForCustomer(order, tableKey.tableId.name),
    );

    const sessionSummary = {
      total_orders: mappedOrders.length,
      total_amount: mappedOrders.reduce(
        (sum, order) => sum + (parseFloat(order.total) || 0),
        0,
      ),
      total_items: mappedOrders.reduce(
        (sum, order) =>
          sum + order.details.reduce((itemSum, item) => itemSum + (item.quantity || 0), 0),
        0,
      ),
      table_name: tableKey.tableId.name,
      table_key: key,
      first_order_time: mappedOrders[0]?.order_time || null,
      last_order_time: mappedOrders[mappedOrders.length - 1]?.order_time || null,
    };

    res.json({
      orders: mappedOrders,
      summary: sessionSummary,
    });
  } catch (error) {
    console.error('Error fetching customer orders:', error);
    res.status(500).json({ message: 'Lỗi khi lấy thông tin đơn hàng' });
  }
};

const requestPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { table_key } = req.body;

    if (!table_key) {
      return res.status(400).json({ message: 'Thiếu key QR của bàn' });
    }

    const response = await serviceClient.serviceHelpers.order.requestPayment(id, {
      table_key,
    });

    res.json(response.data);
  } catch (error) {
    console.error('Error requesting payment:', error);
    if (error.response) {
      return res.status(error.response.status).json(error.response.data);
    }
    res.status(500).json({ message: 'Lỗi khi yêu cầu thanh toán' });
  }
};

module.exports = {
  validateOrderKey,
  getTableInfo,
  getMenu,
  getBuffetMenu,
  createCustomerOrder,
  createBuffetOrder,
  addBuffetFood,
  getCustomerOrders,
  requestPayment,
};
