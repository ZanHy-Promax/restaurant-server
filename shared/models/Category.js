const mongoose = require('mongoose');
const { Schema } = mongoose;

const categorySchema = new Schema({
  name:     { type: String, required: true, trim: true },
  is_drink: { type: Boolean, default: false },
}, { timestamps: true, collection: 'categories' });

module.exports = mongoose.model('Category', categorySchema);
