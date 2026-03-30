const { serviceClient } = require('../../shared');
const Order = require('../../shared/models/Order');
const Table = require('../../shared/models/Table');
const TableKey = require('../../shared/models/TableKey');
const Food = require('../../shared/models/Food');
const User = require('../../shared/models/User');
const KitchenQueue = require('../../shared/models/KitchenQueue');

const safeOrder = (order) => {
  if (!order) return null;
  const obj = order.toObject ? order.toObject() : { ...order };
  obj.id = obj._id;
  // Rename items to details and items for backward compatibility
  if (obj.items) {
      obj.details = obj.items.map(item => ({
          ...item,
          id: item._id, // order_detail_id equivalent
          food_id: item.foodId,
          food_name: item.foodNameSnapshot || item.customName,
          food_image: item.foodImageSnapshot,
          order_id: obj._id
      }));
      obj.items = obj.details;
  }
  obj.table_id = obj.tableId;
  obj.user_id = obj.userId;
  obj.table_key = obj.tableKey || null;
  obj.payment_status = obj.paymentStatus || 'unpaid';
  obj.order_time = obj.orderTime;
  return obj;
};

const validateTableKey = async (table_id, table_key, isStaffRequest) => {
  if (isStaffRequest && !table_key) {
    return true;
  }

  if (!table_key) {
    return false;
  }

  const keyResult = await TableKey.findOne({
    keyValue: table_key,
    tableId: table_id,
    isValid: true,
    expiresAt: { $gt: new Date() }
  });

  return !!keyResult;
};

const createOrder = async (req, res) => {
  try {
    const { table_id, user_id, items, table_key, is_buffet, buffet_price } = req.body;

    const isStaffRequest = !!user_id;

    if (!table_id || !items || items.length === 0) {
      return res.status(400).json({ message:'Thiếu thông tin' });
    }

    if (!isStaffRequest && !table_key) {
      return res.status(400).json({ message: 'Thiếu table_key' });
    }

    const keyValid = await validateTableKey(table_id, table_key, isStaffRequest);
    if (!keyValid) {
      return res.status(403).json({ message:'Key không hợp lệ hoặc đã hết hạn' });
    }

    const uniqueFoodIds = [...new Set(items.map(item => item.food_id))];
    const foodItems = await Food.find({ _id: { $in: uniqueFoodIds } });
    const foodMap = new Map();
    foodItems.forEach(f => foodMap.set(f._id.toString(), f));

    for (const id of uniqueFoodIds) {
      if (!foodMap.has(id.toString())) {
        return res.status(404).json({ message:`Không tìm thấy món ${id}` });
      }
    }

    let total = 0;
    if (is_buffet) {
      total = buffet_price || 299000;
    } else {
      total = items.reduce((sum, item) => {
        const food = foodMap.get(item.food_id.toString());
        return sum + (food.price * item.quantity);
      }, 0);
    }

    const orderItems = items.map(item => {
        const food = foodMap.get(item.food_id.toString());
        return {
            foodId: food._id,
            foodNameSnapshot: food.name,
            foodImageSnapshot: food.image_url,
            quantity: item.quantity,
            price: food.price
        };
    });

    const order = await Order.create({
      tableId: table_id,
      userId: user_id || null,
      orderTime: new Date(),
      status: 'Chờ xác nhận',
      total: total,
      tableKey: table_key || null,
      isBuffet: is_buffet ? true : false,
      paymentStatus: 'unpaid',
      items: orderItems
    });

    await Table.findByIdAndUpdate(table_id, { status: 'Chờ xác nhận' });

    if (req.io) {
      req.io.to(`table_${table_id}`).emit('new_order', {
        order_id: order._id,
        table_id,
        status: order.status,
      });
    }

    res.status(201).json(safeOrder(order));

  } catch (err) {
    console.error(err);
    res.status(500).json({ message:'Lỗi tạo đơn' });
  }
};

const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('tableId', 'name')
      .populate('userId', 'username')
      .sort({ orderTime: -1 });

    const formattedOrders = orders.map(order => {
        const obj = safeOrder(order);
        obj.table_name = order.tableId ? order.tableId.name : null;
        obj.user_username = order.userId ? order.userId.username : null;
        obj.table_key = order.tableKey || null;
        return obj;
    });

    res.json(formattedOrders);

  } catch (e) {
    console.error(e);
    res.status(500).json({ message:'Lỗi lấy orders' });
  }
};

const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findById(id)
      .populate('tableId', 'name')
      .populate('userId', 'username');

    if (!order) {
      return res.status(404).json({ message:'Không tìm thấy đơn' });
    }

    const formattedOrder = safeOrder(order);
    formattedOrder.table_name = order.tableId ? order.tableId.name : null;
    formattedOrder.user_username = order.userId ? order.userId.username : null;

    res.json(formattedOrder);

  } catch (e) {
    console.error(e);
    res.status(500).json({ message:'Lỗi lấy order' });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const id = req.params.id;
    const { status } = req.body;

    console.log(`🔄 Updating order ${id} status to: ${status}`);

    const order = await Order.findById(id);

    if (!order) {
      console.error(`❌ Order ${id} not found`);
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    const oldStatus = order.status;
    order.status = status;
    await order.save();

    console.log(`✅ Order ${id} status updated from "${oldStatus}" to "${status}"`);

    if (req.io) {
      const eventData = {
        order_id: id,
        table_id: order.tableId,
        status: status
      };
      console.log(`📢 Emitting order_status_updated event:`, eventData);
      req.io.emit('order_status_updated', eventData);
    } else {
      console.warn(`⚠️ req.io is not available, cannot emit socket event`);
    }

    return res.json({ success: true, order_id: id, status: status });
  } catch (err) {
    console.error('❌ Error updating order status:', err);
    res.status(500).json({ message: "Lỗi cập nhật trạng thái đơn" });
  }
};

const requestPayment = async (req, res) => {
  try {
    const orderId = req.params.id;

    const firstOrder = await Order.findById(orderId);

    if (!firstOrder) {
      return res.status(404).json({ message: "Không tìm thấy đơn hàng" });
    }

    const { tableId, tableKey } = firstOrder;

    if (!tableKey) {
      return res.status(400).json({ message: "Không có table_key để tính tổng session" });
    }

    const allOrders = await Order.find({
      tableId: tableId,
      tableKey: tableKey,
      paymentStatus: { $ne: 'paid' },
      status: { $ne: 'Đã thanh toán' }
    }).sort({ orderTime: 1 });

    let sessionTotal = 0;
    const orderIds = [];

    for (const order of allOrders) {
      orderIds.push(order._id);
      if (order.isBuffet) {
        sessionTotal += order.total || 0;
      } else {
        const itemsTotal = order.items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
        sessionTotal += itemsTotal;
      }
    }

    await Order.updateMany(
      {
        tableId: tableId,
        tableKey: tableKey,
        paymentStatus: { $ne: 'paid' }
      },
      {
        $set: {
          paymentStatus: 'waiting',
          status: 'Yêu cầu thanh toán'
        }
      }
    );

    // Gọi Payment Service trực tiếp
    await serviceClient.serviceHelpers.payment.request({
      order_id: orderId,
      table_id: tableId,
      table_key: tableKey,
      amount: sessionTotal,
      order_ids: orderIds,
      order_count: allOrders.length
    });

    if (req.io) {
      req.io.emit('order_status_updated', {
        order_id: orderId,
        table_id: tableId,
        status: 'Yêu cầu thanh toán',
        payment_status: 'waiting'
      });
    }

    res.json({ 
      success: true, 
      message: "Đã gửi yêu cầu thanh toán", 
      total: sessionTotal,
      order_count: allOrders.length,
      order_ids: orderIds
    });

  } catch (error) {
    console.error("Error request payment:", error);
    res.status(500).json({ success: false, message: "Lỗi xử lý yêu cầu thanh toán" });
  }
};

const completePayment = async (req, res) => {
  try {
    const { table_id, table_key, order_ids = [] } = req.body;

    if (!table_id || !table_key) {
      return res.status(400).json({ message: 'Thiếu table_id hoặc table_key' });
    }

    const normalizedKey = table_key.trim();

    const keyValid = await TableKey.findOne({
        tableId: table_id,
        keyValue: normalizedKey,
        isValid: true
    });

    if (!keyValid) {
      return res.status(403).json({ message: 'table_key không hợp lệ hoặc đã hết hạn' });
    }

    let targetOrderIds = Array.isArray(order_ids) && order_ids.length > 0
      ? order_ids
      : [];

    const query = {
        tableId: table_id,
        tableKey: normalizedKey,
        paymentStatus: { $ne: 'paid' }
    };
    if (targetOrderIds.length > 0) {
        query._id = { $in: targetOrderIds };
    }

    const ordersToUpdate = await Order.find(query);
    targetOrderIds = ordersToUpdate.map(o => o._id);

    if (targetOrderIds.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đơn nào cần cập nhật' });
    }

    await Order.updateMany(
      { _id: { $in: targetOrderIds } },
      {
        $set: {
            status: 'Đã thanh toán',
            paymentStatus: 'paid'
        }
      }
    );

    await Table.findByIdAndUpdate(table_id, {
        status: 'Trống', is_buffet: false
    });

    await TableKey.updateMany(
        { tableId: table_id },
        { $set: { isValid: false } }
    );

    if (req.io) {
      targetOrderIds.forEach(id => {
        req.io.emit('order_status_updated', {
          order_id: id,
          table_id: table_id,
          status: 'Đã thanh toán'
        });
      });

      req.io.to(`table_${table_id}`).emit('table_closed', {
        table_id: table_id,
        reason: 'payment_completed'
      });
    }

    res.json({
      success: true,
      message: 'Đã hoàn tất thanh toán và đóng bàn',
      table_id: table_id,
      order_ids: targetOrderIds
    });
  } catch (error) {
    console.error('Error completing payments:', error);
    res.status(500).json({ message: 'Lỗi khi hoàn tất thanh toán' });
  }
};

const confirmOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findById(id).populate('tableId');

    if (!order) {
      return res.status(404).json({ message:'Không tìm thấy đơn' });
    }

    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ message:'Đơn đã thanh toán' });
    }

    const queueItems = [];
    for (const item of order.items) {
      if (!item.foodId) continue;
      
      queueItems.push({
          orderId: order._id,
          orderItemId: item._id,
          tableId: order.tableId._id,
          tableNameSnapshot: order.tableId.name,
          foodId: item.foodId,
          foodNameSnapshot: item.foodNameSnapshot,
          foodImageSnapshot: item.foodImageSnapshot,
          quantity: item.quantity,
          status: 'Chờ chế biến',
          updatedAt: new Date()
      });
    }

    if (queueItems.length > 0) {
        await KitchenQueue.insertMany(queueItems);
    }

    order.status = 'Đang chế biến';
    await order.save();

    if (req.io) {
      req.io.to(`table_${order.tableId._id}`).emit("order_status_updated", {
        order_id: id, status:'Đang chế biến'
      });
    }

    res.json({ message:'Đã gửi bếp' });

  } catch (e) {
    console.error(e);
    res.status(500).json({ message:'Lỗi gửi bếp' });
  }
};

module.exports = {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  requestPayment,
  completePayment,
  confirmOrder
};
