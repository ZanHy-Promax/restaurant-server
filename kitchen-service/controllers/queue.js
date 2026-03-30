const KitchenQueue = require('../../shared/models/KitchenQueue');
const Order = require('../../shared/models/Order');

const getQueue = async (req, res) => {
  try {
    const queueItems = await KitchenQueue.find({
      status: { $in: ['Chờ chế biến', 'Đang chế biến'] }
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

    if (req.io) {
      req.io.emit('kitchen_update');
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
    await KitchenQueue.findByIdAndDelete(id);
    if (req.io) req.io.emit('kitchen_update');
    res.json({ message: 'Đã xóa món ăn khỏi hàng đợi' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Lỗi xóa hàng đợi bếp' });
  }
};

const clearCompletedItems = async (req, res) => {
  try {
    await KitchenQueue.deleteMany({ status: 'Hoàn thành' });
    if (req.io) req.io.emit('kitchen_update');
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
        today_completed: completed
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Lỗi lấy thống kê' });
  }
};

const notifyNewOrder = async (req, res) => {
  if (req.io) req.io.emit('kitchen_update');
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
