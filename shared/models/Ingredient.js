const mongoose = require('mongoose');
const { Schema } = mongoose;

const ingredientSchema = new Schema({
  name:               { type: String, required: true, trim: true },
  unit:               { type: String, required: true },
  quantity:           { type: Number, required: true, default: 0 },
  lowStockThreshold:  { type: Number, default: 10 },
}, { timestamps: true, collection: 'ingredients' });

ingredientSchema.index({ quantity: 1 });

module.exports = mongoose.model('Ingredient', ingredientSchema);
