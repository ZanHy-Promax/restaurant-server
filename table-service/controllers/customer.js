const { db, serviceClient } = require('../../shared');
const path = require('path');

const TABLE_DB = process.env.TABLE_DB || process.env.DB_DATABASE;
const ORDER_DB = process.env.ORDER_DB || process.env.DB_DATABASE;
const MENU_DB = process.env.MENU_DB || process.env.DB_DATABASE;

const tableDbQuery = (query, params = []) =>
  db.executeQuery(query, params, { database: TABLE_DB });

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

    const keyResult = await tableDbQuery(
      `
      SELECT tk.*, t.name as table_name
      FROM ${TABLE_DB}.dbo.table_keys tk
      JOIN ${TABLE_DB}.dbo.tables t ON tk.table_id = t.id
      WHERE tk.table_id = @tableId
        AND tk.key_value = @key
        AND tk.is_valid = @isValid
    `,
      [
        { name: 'tableId', type: db.sql.Int, value: table_id },
        { name: 'key', type: db.sql.NVarChar(100), value: key },
        { name: 'isValid', type: db.sql.Bit, value: true },
      ],
    );

    if (keyResult.recordset.length === 0) {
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

    req.tableKey = keyResult.recordset[0];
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

    const result = await tableDbQuery(
      "SELECT *, CASE WHEN is_buffet = 1 THEN N'Bàn Buffet' ELSE N'Bàn Thường' END as table_type FROM tables WHERE id = @id",
      [{ name: 'id', type: db.sql.Int, value: id }],
    );

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy bàn' });
    }

    res.json(result.recordset[0]);
  } catch (error) {
    console.error('Error fetching table info:', error);
    res.status(500).json({ message: 'Lỗi khi lấy thông tin bàn' });
  }
};

const getMenu = async (req, res) => {
  try {
    const categoriesResult = await tableDbQuery(
      `SELECT * FROM ${MENU_DB}.dbo.categories ORDER BY name`,
    );

    const foodsResult = await tableDbQuery(
      `
      SELECT f.*, c.name as category_name
      FROM ${MENU_DB}.dbo.foods f
      LEFT JOIN ${MENU_DB}.dbo.categories c ON f.category_id = c.id
      ORDER BY c.name, f.name
    `,
    );

    const categories = categoriesResult.recordset;
    const foods = foodsResult.recordset;

    const menu = categories.map((category) => ({
      ...category,
      foods: foods.filter((food) => food.category_id === category.id),
    }));

    res.json(menu);
  } catch (error) {
    console.error('Error fetching menu:', error);
    res.status(500).json({ message: 'Lỗi khi lấy menu' });
  }
};

const getBuffetMenu = async (req, res) => {
  try {
    const categoriesResult = await tableDbQuery(
      `SELECT * FROM ${MENU_DB}.dbo.categories ORDER BY is_drink, name`,
    );

    const foodsResult = await tableDbQuery(
      `
      SELECT f.*, c.name as category_name, c.is_drink
      FROM ${MENU_DB}.dbo.foods f
      LEFT JOIN ${MENU_DB}.dbo.categories c ON f.category_id = c.id
      ORDER BY c.is_drink, c.name, f.name
    `,
    );

    const categories = categoriesResult.recordset;
    const foods = foodsResult.recordset;

    const foodCategories = categories
      .filter((cat) => !cat.is_drink)
      .map((category) => ({
        ...category,
        foods: foods.filter((food) => food.category_id === category.id),
      }));

    const drinkCategories = categories
      .filter((cat) => cat.is_drink)
      .map((category) => ({
        ...category,
        foods: foods.filter((food) => food.category_id === category.id),
      }));

    res.json({
      foods: foodCategories,
      drinks: drinkCategories,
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
      return res
        .status(400)
        .json({ message: 'Thiếu thông tin bàn hoặc món ăn' });
    }

    if (!table_key) {
      return res.status(400).json({ message: 'Thiếu table_key' });
    }

    const { isValidActiveTableKey } = require('./keys');
    const keyValid = await isValidActiveTableKey(table_id, table_key);
    if (!keyValid) {
      return res
        .status(403)
        .json({ message: 'Table key không hợp lệ hoặc đã hết hạn' });
    }

    // Gọi Order Service trực tiếp, không qua API Gateway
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
      return res
        .status(403)
        .json({ message: 'Table key không hợp lệ hoặc đã hết hạn' });
    }

    const buffetSessionId = `buffet_${table_id}_${Date.now()}`;

    // Gọi Order Service trực tiếp, không qua API Gateway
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
      return res
        .status(400)
        .json({ message: 'Thiếu thông tin bàn hoặc món ăn' });
    }

    if (!table_key) {
      return res.status(400).json({ message: 'Thiếu table_key' });
    }

    const { isValidActiveTableKey } = require('./keys');
    const keyValid = await isValidActiveTableKey(table_id, table_key);
    if (!keyValid) {
      return res
        .status(403)
        .json({ message: 'Table key không hợp lệ hoặc đã hết hạn' });
    }

    // Gọi Order Service trực tiếp, không qua API Gateway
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

    let orderQuery = `
      SELECT o.id, o.table_id, o.user_id, o.order_time, o.status, o.total, o.table_key,
             o.buffet_session_id, o.buffet_package_id, o.buffet_package_name,
             t.name as table_name,
             CASE WHEN o.is_buffet IS NULL THEN 0 ELSE o.is_buffet END as is_buffet,
             CASE WHEN o.payment_status IS NULL THEN 'unpaid' ELSE o.payment_status END as payment_status
      FROM ${ORDER_DB}.dbo.orders o
      LEFT JOIN ${TABLE_DB}.dbo.tables t ON o.table_id = t.id
      WHERE o.table_id = @tableId
        AND o.table_key = @tableKey
        AND (o.status IS NULL OR o.status <> N'Đã thanh toán')
        AND (o.payment_status IS NULL OR o.payment_status <> 'paid')
      ORDER BY o.order_time ASC
    `;

    const queryParams = [
      { name: 'tableId', type: db.sql.Int, value: table_id },
      { name: 'tableKey', type: db.sql.NVarChar(100), value: key },
    ];

    const orderResult = await tableDbQuery(orderQuery, queryParams);

    if (orderResult.recordset.length === 0) {
      return res.json(null);
    }

    const orders = orderResult.recordset;
    
    if (orders.length === 0) {
      return res.json(null);
    }
    
    const allOrderIds = orders.map(o => o.id);
    
    // Sử dụng cách an toàn hơn để query nhiều order_ids
    // Tạo query với từng order_id riêng để đảm bảo lấy được tất cả details
    let detailsQuery = `
      SELECT od.*, od.order_id,
             COALESCE(od.custom_name, f.name) as food_name,
             f.image_url as food_image
      FROM ${ORDER_DB}.dbo.order_details od
      LEFT JOIN ${MENU_DB}.dbo.foods f ON od.food_id = f.id
      WHERE od.order_id IN (${allOrderIds.map((_, i) => `@orderId${i}`).join(',')})
      ORDER BY od.order_id, od.id
    `;
    
    const detailsParams = allOrderIds.map((id, i) => ({
      name: `orderId${i}`,
      type: db.sql.Int,
      value: id
    }));
    
    console.log(`🔍 Querying details for ${allOrderIds.length} orders:`, allOrderIds);
    const detailsResult = await tableDbQuery(detailsQuery, detailsParams);
    
    console.log(`📦 Lấy được ${detailsResult.recordset.length} items từ ${orders.length} orders`);
    console.log(`📦 Order IDs: ${allOrderIds.join(', ')}`);
    console.log(`📦 Details sample:`, detailsResult.recordset.slice(0, 3));
    
    // Gán details vào từng order
    orders.forEach(order => {
      // Đảm bảo filter đúng order_id (so sánh số)
      order.details = detailsResult.recordset.filter(d => Number(d.order_id) === Number(order.id));
      console.log(`📦 Order #${order.id}: ${order.details.length} items`, order.details);
      
      // Nếu không có details, cảnh báo
      if (order.details.length === 0) {
        console.warn(`⚠️ Order #${order.id} không có items trong order_details table!`);
        console.warn(`   Order total: ${order.total}, Status: ${order.status}`);
      }
    });

    const sessionSummary = {
      total_orders: orders.length,
      total_amount: orders.reduce((sum, o) => sum + (parseFloat(o.total) || 0), 0),
      total_items: detailsResult.recordset.reduce((sum, d) => sum + (d.quantity || 0), 0),
      table_name: orders[0]?.table_name || 'N/A',
      table_key: key,
      first_order_time: orders[0]?.order_time,
      last_order_time: orders[orders.length - 1]?.order_time
    };

    console.log(`📊 Session summary:`, sessionSummary);

    res.json({
      orders: orders,
      summary: sessionSummary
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
      return res
        .status(400)
        .json({ message: 'Thiếu key QR của bàn' });
    }

    // Gọi Order Service trực tiếp, không qua API Gateway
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
  requestPayment
};

