const mongoose = require('mongoose');
const { Schema } = mongoose;

// Role là enum cứng – không cần collection riêng
const ROLES = ['admin', 'manager', 'cashier', 'kitchen', 'guest'];

const userSchema = new Schema({
  username:     { type: String, required: true, unique: true, trim: true, index: true },
  password:     { type: String, required: true },
  role_id:      { type: Number, default: 5 },   // 1=admin,2=manager,3=cashier,4=kitchen,5=guest
  role_name:    { type: String, default: 'guest' },
  full_name:    { type: String, default: null },
  phone_number: { type: String, default: null },
  age:          { type: Number, default: null },
  email:        { type: String, default: null },
  address:      { type: String, default: null },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, collection: 'users' });

// Giữ virtual id để tương thích response cũ
userSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id;
    return ret;
  }
});

module.exports = mongoose.model('User', userSchema);
