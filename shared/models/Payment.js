const mongoose = require('mongoose');
const { Schema } = mongoose;

const paymentSchema = new Schema({
  orderId:        { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  tableId:        { type: Schema.Types.ObjectId, ref: 'Table', default: null },
  tableKey:       { type: String, default: null },
  sessionOrderIds:{ type: [Schema.Types.ObjectId], default: [] },
  amount:         { type: Number, required: true },
  method:         { type: String, default: 'cash' },
  paidAt:         { type: Date, default: Date.now },
}, { timestamps: false, collection: 'payments' });

module.exports = mongoose.model('Payment', paymentSchema);
