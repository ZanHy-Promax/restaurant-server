const mongoose = require('mongoose');
const { Schema } = mongoose;

const tableKeySchema = new Schema({
  tableId:   { type: Schema.Types.ObjectId, ref: 'Table', required: true, index: true },
  keyValue:  { type: String, required: true, unique: true, index: true },
  expiresAt: { type: Date, required: true, index: true },
  isValid:   { type: Boolean, default: true, index: true },
  deviceSession: { type: String },
}, { timestamps: { createdAt: 'createdAt', updatedAt: false }, collection: 'table_keys' });

// Compound index for session lookup
tableKeySchema.index({ tableId: 1, keyValue: 1 });
// TTL index – expired docs auto-deleted after 7 days post-expiry (cleanup only; isValid still guards business logic)
tableKeySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 7 * 24 * 3600 });

module.exports = mongoose.model('TableKey', tableKeySchema);
