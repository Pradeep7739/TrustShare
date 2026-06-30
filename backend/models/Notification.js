const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // recipient (owner)
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },                 // who triggered
  type:     { type: String, enum: ['booking_request', 'booking_approved', 'booking_cancelled', 'general'], default: 'general' },
  title:    { type: String, required: true },
  message:  { type: String, required: true },
  bookingId:{ type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
  itemId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Item' },
  isRead:   { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
