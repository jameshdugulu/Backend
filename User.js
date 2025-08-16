const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName:  { type: String, required: true, trim: true },
  email:     { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:  { type: String, required: true },
  address:   { type: String, default: '' },
  bio:       { type: String, default: '' },
  occupation:{ type: String, default: '' },
  expertise: { type: String, default: '' },
  role:      { type: String, enum: ['user','mentor','admin', 'mentee'], default: 'user' },
}, { timestamps: true });

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
