const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  mentorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  menteeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  menteeEmail: { type: String, required: true },
  questions: { type: String, required: true },
  status: { type: String, enum: ['pending','accepted','rejected'], default: 'pending' },
  review: {
    score: { type: Number, min: 1, max: 5 },
    remark: { type: String }
  }
}, { timestamps: true });

module.exports = mongoose.model('Session', sessionSchema);
