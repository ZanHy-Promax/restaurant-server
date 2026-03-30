const KitchenQueue = require('../../shared/models/KitchenQueue');
const Order = require('../../shared/models/Order');

const emitKitchenEvent = (req, eventName, payload = {}) => {
  if (req.io) {
    req.io.emit(eventName, payload);
  }
};

const syncOrderStatusFromQueue = async (req, orderId, tableId) => {
  if (!orderId) {
    return null;
  }

  const queueItems = await KitchenQueue.find({ orderId });
  if (queueItems.length === 0) {
    return null;
  }

  let nextStatus = 'Chờ chế biến';
  if (queueItems.every((item) => item.status === 'Hoàn thành')) {
    nextStatus = 'Hoàn thành';
  } else if (queueItems.some((item) => item.status === 'Đang chế biến')) {
    nextStatus = 'Đang chế biến';
  }

  const order = await Order.findById(orderId);
  if (!order) {
    return null;
  }

  if (order.status !== nextStatus) {
    order.status = nextStatus;
    await order.save();
  }

  const payload = {
    order_id: order._id,
    table_id: tableId || order.tableId,
    status: order.status,
  };

  emitKitchenEvent(req, 'order_status_updated', payload);
  return payload;
};

const getQueue = async (req, res) => {
  try {
    const queueItems = await KitchenQueue.find({
      status: { $in: ['Chờ chế biến', 'Đang chế biến', 'Hoàn thành'] }
    }).sort({ updatedAt: 1 });

    const formattedQueue = queueItems.map(item => ({
      id: item._id,
      order_id: item.orderId,
      order_detail_id: item.orderItemId,
      table_id: item.tableId,
      table_name: item.tableNameSnapshot,
      food_name: item.foodNameSnapshot,
      food_image: item.foodImageSnapshot,
      quantity: item.quantity,
      status: item.status,
      updated_at: item.updatedAt
    }));

    res.json(formattedQueue);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message:'Lỗi lấy danh sách bếp' });
  }
};

const updateQueueItemStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const queueItem = await KitchenQueue.findById(id);

    if (!queueItem) {
      return res.status(404).json({ message:'Không tìm thấy món ăn trong hàng đợi bếp' });
    }

    queueItem.status = status;
    queueItem.updatedAt = new Date();
    await queueItem.save();

    emitKitchenEvent(req, 'queue_status_updated', {
      id: queueItem._id,
      order_id: queueItem.orderId,
      order_detail_id: queueItem.orderItemId,
      table_id: queueItem.tableId,
      status: queueItem.status,
      updated_at: queueItem.updatedAt,
    });

    await syncOrderStatusFromQueue(req, queueItem.orderId, queueItem.tableId);

    if (status === 'Hoàn thành') {
      emitKitchenEvent(req, 'queue_item_delivered', {
        id: queueItem._id,
        order_id: queueItem.orderId,
        order_detail_id: queueItem.orderItemId,
        table_id: queueItem.tableId,
        food_name: queueItem.foodNameSnapshot,
        quantity: queueItem.quantity,
        status: queueItem.status,
      });
    }

    res.json({ message:'Đã cập nhật trạng thái', status });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message:'Lỗi cập nhật trạng thái bếp' });
  }
};

const deleteQueueItem = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedItem = await KitchenQueue.findByIdAndDelete(id);
    emitKitchenEvent(req, 'queue_status_updated', {
      id,
      deleted: true,
      table_id: deletedItem?.tableId || null,
      order_id: deletedItem?.orderId || null,
    });

    if (deletedItem?.orderId) {
      await syncOrderStatusFromQueue(req, deletedItem.orderId, deletedItem.tableId);
    }

    res.json({ message: 'Đã xóa món ăn khỏi hàng đợi' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Lỗi xóa hàng đợi bếp' });
  }
};

const clearCompletedItems = async (req, res) => {
  try {
    const result = await KitchenQueue.deleteMany({ status: 'Hoàn thành' });
    emitKitchenEvent(req, 'completed_items_cleared', {
      deleted_count: result.deletedCount || 0,
    });
    res.json({ message: 'Đã dọn dẹp hàng đợi hoàn thành' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Lỗi dọn dẹp hàng đợi' });
  }
};

const getStats = async (req, res) => {
  try {
    const waiting = await KitchenQueue.countDocuments({ status: 'Chờ chế biến' });
    const processing = await KitchenQueue.countDocuments({ status: 'Đang chế biến' });
    const completed = await KitchenQueue.countDocuments({ status: 'Hoàn thành' });
    
    res.json({
        total_waiting: waiting,
        total_processing: processing,
        today_completed: completed,
        pending_count: waiting,
        cooking_count: processing,
        completed_count: completed
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Lỗi lấy thống kê' });
  }
};

const notifyNewOrder = async (req, res) => {
  emitKitchenEvent(req, 'new_order_items', req.body || {});
  res.json({ message: 'Đã thông báo bếp' });
};

module.exports = {
  getQueue,
  updateQueueItemStatus,
  deleteQueueItem,
  clearCompletedItems,
  getStats,
  notifyNewOrder
};
