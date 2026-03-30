const mongoose = require('mongoose');
const { Schema } = mongoose;

const paymentRequestSchema = new Schema({
  orderId:        { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  tableId:        { type: Schema.Types.ObjectId, ref: 'Table', required: true },
  tableKey:       { type: String, default: null },
  sessionOrderIds:{ type: [Schema.Types.ObjectId], default: [] },
  total:          { type: Number, required: true },
  status:         { type: String, default: 'waiting', index: true },
  requestTime:    { type: Date, default: Date.now },
}, { timestamps: false, collection: 'payment_requests' });

paymentRequestSchema.index({ status: 1, requestTime: 1 });

module.exports = mongoose.model('PaymentRequest', paymentRequestSchema);
