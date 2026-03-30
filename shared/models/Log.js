const mongoose = require('mongoose');
const { Schema } = mongoose;

const logSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true },
}, { timestamps: { createdAt: 'created_at', updatedAt: false }, collection: 'logs' });

module.exports = mongoose.model('Log', logSchema);
