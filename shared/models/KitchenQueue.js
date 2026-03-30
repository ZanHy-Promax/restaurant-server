const mongoose = require('mongoose');
const { Schema } = mongoose;

const kitchenQueueSchema = new Schema({
  orderId:           { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  orderItemId:       { type: Schema.Types.ObjectId, required: true },  // ref to order.items._id
  tableId:           { type: Schema.Types.ObjectId, ref: 'Table', required: true },
  tableNameSnapshot: { type: String },  // snapshot để bếp hiển thị không cần join
  foodId:            { type: Schema.Types.ObjectId, ref: 'Food', default: null },
  foodNameSnapshot:  { type: String },  // snapshot
  foodImageSnapshot: { type: String },  // snapshot
  quantity:          { type: Number, default: 1 },
  status:            { type: String, default: 'Chờ chế biến', index: true },
  updatedAt:         { type: Date, default: Date.now, index: true },
}, { timestamps: false, collection: 'kitchen_queue' });

// Compound index cho dashboard bếp
kitchenQueueSchema.index({ status: 1, updatedAt: 1 });

module.exports = mongoose.model('KitchenQueue', kitchenQueueSchema);
