const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
  pricePerDay: { type: Number, required: true },
  depositAmount: { type: Number, required: true },
  images: [{ type: String }],
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true } // [longitude, latitude]
  },
  availability: [{
    startDate: { type: Date },
    endDate: { type: Date }
  }],
  isAvailable: { type: Boolean, default: true },
  aiSuggestedPrice: { type: Number },
  likesCount: { type: Number, default: 0 },
  pickupAddress: { type: String, required: true }
}, { timestamps: true });

itemSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Item', itemSchema);
