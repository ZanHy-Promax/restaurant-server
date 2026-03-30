const mongoose = require('mongoose');
const { Schema } = mongoose;

const tableSchema = new Schema({
  name:   { type: String, required: true, trim: true },
  status: { type: String, default: 'Trống' },
  is_buffet: { type: Boolean, default: false },
}, { timestamps: true, collection: 'tables' });

module.exports = mongoose.model('Table', tableSchema);
