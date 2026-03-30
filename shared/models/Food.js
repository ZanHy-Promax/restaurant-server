const mongoose = require('mongoose');
const { Schema } = mongoose;

const foodIngredientSchema = new Schema({
  ingredientId:    { type: Schema.Types.ObjectId, ref: 'Ingredient', required: true },
  ingredientName:  { type: String },   // snapshot
  unit:            { type: String },   // snapshot
  amount:          { type: Number, required: true },
}, { _id: false });

const foodSchema = new Schema({
  name:          { type: String, required: true, trim: true },
  price:         { type: Number, required: true },
  image_url:     { type: String, default: null },
  category_id:   { type: Schema.Types.ObjectId, ref: 'Category', default: null },
  category_name: { type: String, default: null },  // snapshot for read performance
  ingredients:   [foodIngredientSchema],
}, { timestamps: true, collection: 'foods' });

module.exports = mongoose.model('Food', foodSchema);
