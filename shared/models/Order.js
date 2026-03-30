const mongoose = require('mongoose');
const { Schema } = mongoose;

const orderItemSchema = new Schema({
  foodId:             { type: Schema.Types.ObjectId, ref: 'Food', default: null },
  foodNameSnapshot:   { type: String },      // snapshot – tránh join sang menu
  foodImageSnapshot:  { type: String },      // snapshot
  quantity:           { type: Number, required: true, default: 1 },
  price:              { type: Number, required: true, default: 0 },
  customName:         { type: String, default: null }, // VD: "Buffet - Gói A"
  isFreeDrink:        { type: Boolean, default: false },
}, { _id: true });

const orderSchema = new Schema({
  tableId:           { type: Schema.Types.ObjectId, ref: 'Table', required: true },
  tableKey:          { type: String, default: null, index: true },
  userId:            { type: Schema.Types.ObjectId, ref: 'User', default: null },
  userSnapshot:      { type: String, default: null }, // username snapshot
  orderTime:         { type: Date, default: Date.now },
  status:            { type: String, default: 'Chờ xác nhận', index: true },
  paymentStatus:     { type: String, default: 'unpaid', index: true },
  total:             { type: Number, default: 0 },
  isBuffet:          { type: Boolean, default: false },
  buffetSessionId:   { type: String, default: null },
  buffetPackageId:   { type: Schema.Types.ObjectId, default: null },
  buffetPackageName: { type: String, default: null },
  items:             [orderItemSchema],
}, { timestamps: true, collection: 'orders' });

// Compound index cho session thanh toán – đây là index quan trọng nhất
orderSchema.index({ tableId: 1, tableKey: 1, paymentStatus: 1 });
orderSchema.index({ orderTime: -1 });

module.exports = mongoose.model('Order', orderSchema);
