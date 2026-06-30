const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  itemId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating:   { type: Number, required: true, min: 1, max: 5 },
  comment:  { type: String, required: true, trim: true },
}, { timestamps: true });

// One review per user per item
reviewSchema.index({ itemId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
