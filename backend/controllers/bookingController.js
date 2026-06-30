const Booking      = require('../models/Booking');
const Item         = require('../models/Item');
const Notification = require('../models/Notification');
const { recalculateTrust } = require('../utils/trustScore');

const createBooking = async (req, res, next) => {
  try {
    const { itemId, ownerId, startDate, endDate, totalPrice } = req.body;

    // Create the booking
    const booking = new Booking({
      itemId,
      renterId: req.user._id,
      ownerId,
      startDate,
      endDate,
      totalPrice,
    });
    const createdBooking = await booking.save();

    // Mark item as unavailable
    await Item.findByIdAndUpdate(itemId, { isAvailable: false });

    // Populate renter info for notification message
    const item = await Item.findById(itemId).select('title');

    // Send notification to owner
    await Notification.create({
      userId:    ownerId,                 // recipient = owner
      senderId:  req.user._id,            // sender = renter
      type:      'booking_request',
      title:     'New Booking Request!',
      message:   `Someone has requested to rent your item "${item?.title || 'your item'}" from ${new Date(startDate).toLocaleDateString()} to ${new Date(endDate).toLocaleDateString()}.`,
      bookingId: createdBooking._id,
      itemId:    itemId,
    });

    res.status(201).json(createdBooking);
  } catch (error) {
    next(error);
  }
};

const getMyBookings = async (req, res, next) => {
  try {
    const query = req.query.as === 'owner' ? { ownerId: req.user._id } : { renterId: req.user._id };
    const bookings = await Booking.find(query)
      .populate('itemId', 'title pricePerDay images category pickupAddress')
      .populate('renterId', 'name avatar trustScore phone residentialAddress')
      .populate('ownerId', 'name avatar trustScore phone residentialAddress')
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    next(error);
  }
};

// Owner approves/rejects a booking
const updateBookingStatus = async (req, res, next) => {
  try {
    const { status } = req.body; // 'Approved' | 'Cancelled'
    const booking = await Booking.findById(req.params.id).populate('itemId', 'title');

    if (!booking) { res.status(404); throw new Error('Booking not found'); }
    if (booking.ownerId.toString() !== req.user._id.toString()) {
      res.status(403); throw new Error('Not authorised');
    }

    booking.status = status;
    await booking.save();

    // If owner cancels → make item available again
    if (status === 'Cancelled') {
      await Item.findByIdAndUpdate(booking.itemId._id, { isAvailable: true });
    }
    // If completed → recalculate both parties' trust scores
    if (status === 'Completed') {
      await recalculateTrust(booking.renterId);
      await recalculateTrust(req.user._id);
    }

    // Notify the renter
    await Notification.create({
      userId:    booking.renterId,
      senderId:  req.user._id,
      type:      status === 'Approved' ? 'booking_approved' : 'booking_cancelled',
      title:     status === 'Approved' ? 'Booking Approved! 🎉' : 'Booking Cancelled',
      message:   status === 'Approved'
        ? `Your booking for "${booking.itemId?.title}" has been approved by the owner.`
        : `Your booking for "${booking.itemId?.title}" was declined by the owner.`,
      bookingId: booking._id,
      itemId:    booking.itemId._id,
    });

    res.json(booking);
  } catch (error) {
    next(error);
  }
};

// Renter cancels their own booking
const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('itemId', 'title');
    if (!booking) { res.status(404); throw new Error('Booking not found'); }
    if (booking.renterId.toString() !== req.user._id.toString()) {
      res.status(403); throw new Error('Not authorised');
    }
    if (['Completed', 'Cancelled'].includes(booking.status)) {
      res.status(400); throw new Error(`Booking is already ${booking.status}`);
    }

    booking.status = 'Cancelled';
    await booking.save();

    // Restore item availability
    await Item.findByIdAndUpdate(booking.itemId._id || booking.itemId, { isAvailable: true });

    // Recalculate renter's trust score (cancellation penalty)
    await recalculateTrust(req.user._id);

    // Notify the owner
    await Notification.create({
      userId:    booking.ownerId,
      senderId:  req.user._id,
      type:      'booking_cancelled',
      title:     'Booking Cancelled by Renter',
      message:   `The renter cancelled their booking for "${booking.itemId?.title || 'your item'}". The item is now available again.`,
      bookingId: booking._id,
      itemId:    booking.itemId._id || booking.itemId,
    });

    res.json({ message: 'Booking cancelled', booking });
  } catch (error) { next(error); }
};

// @desc    Process Smart AI Check-Out
// @route   POST /api/bookings/:id/checkout
// @access  Private
const processCheckout = async (req, res, next) => {
  try {
    const { images } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      res.status(404);
      throw new Error('Booking not found');
    }

    // Only renter can check-out their own rental
    if (booking.renterId.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorised to check-out this booking');
    }

    // AI Analysis Simulation (backend logic)
    // For demo: if "damage" is in the filename or just random 20% chance
    const hasDamage = images.some(img => img.toLowerCase().includes('damage')) || Math.random() < 0.2;
    
    booking.status = hasDamage ? 'Disputed' : 'Completed';
    // Store checkout info (optional, could add to model later)
    await booking.save();

    // Mark item as available again
    await Item.findByIdAndUpdate(booking.itemId, { isAvailable: true });

    // Recalculate trust for both
    await recalculateTrust(booking.renterId);
    await recalculateTrust(booking.ownerId);

    // Notify owner
    await Notification.create({
      userId:    booking.ownerId,
      senderId:  req.user._id,
      type:      hasDamage ? 'dispute_raised' : 'booking_completed',
      title:     hasDamage ? '⚠️ Damage Detected at Check-Out' : '✅ Rental Completed Successfully',
      message:   hasDamage 
        ? `AI analysis detected potential damage during the check-out of your item. The booking is now under Dispute Review.`
        : `The renter has successfully checked-out your item. It's now listed as available again.`,
      bookingId: booking._id,
      itemId:    booking.itemId,
    });

    res.json({
      success: true,
      status: booking.status,
      message: hasDamage ? 'Damage detected - Dispute raised' : 'Check-out successful - No damage found',
    });
  } catch (error) {
    next(error);
  }
};

const extendBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('itemId');
    if (!booking) { res.status(404); throw new Error('Booking not found'); }
    if (booking.renterId.toString() !== req.user._id.toString()) {
      res.status(403); throw new Error('Not authorised to extend this booking');
    }
    const { newEndDate } = req.body;
    if (!newEndDate) return res.status(400).json({ message: "New end date is required" });
    
    // Recalculate price: Add days * item.pricePerDay
    const oldEnd = new Date(booking.endDate);
    const newEnd = new Date(newEndDate);
    const diffTime = (newEnd - oldEnd);
    const addedDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (addedDays <= 0) return res.status(400).json({ message: "New date must be after current end date" });
    
    booking.endDate = newEndDate;
    booking.totalPrice += (addedDays * booking.itemId.pricePerDay);
    
    const updated = await booking.save();
    res.json(updated);
  } catch (err) { next(err); }
};

const adjustBookingFee = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) { res.status(404); throw new Error('Booking not found'); }
    
    // Only owner can adjust (Admin logic can be added later)
    if (booking.ownerId.toString() !== req.user._id.toString()) {
      res.status(403); throw new Error('Not authorised to adjust fees');
    }
    
    const { newTotal } = req.body;
    if (newTotal === undefined) return res.status(400).json({ message: "New total price is required" });
    
    booking.totalPrice = newTotal;
    const updated = await booking.save();
    res.json(updated);
  } catch (err) { next(err); }
};

const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('itemId', 'title pricePerDay images category pickupAddress')
      .populate('renterId', 'name avatar trustScore phone residentialAddress')
      .populate('ownerId', 'name avatar trustScore phone residentialAddress');
    if (!booking) { res.status(404); throw new Error('Booking not found'); }
    
    // Auth check: either owner or renter
    if (booking.renterId._id.toString() !== req.user._id.toString() && booking.ownerId._id.toString() !== req.user._id.toString()) {
      res.status(403); throw new Error('Not authorised to view this booking');
    }
    
    res.json(booking);
  } catch (error) { next(error); }
};

const getAllBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({})
      .populate('itemId', 'title pricePerDay images category pickupAddress')
      .populate('renterId', 'name avatar trustScore phone residentialAddress')
      .populate('ownerId', 'name avatar trustScore phone residentialAddress')
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) { next(error); }
};

module.exports = { createBooking, getMyBookings, getBookingById, getAllBookings, updateBookingStatus, cancelBooking, processCheckout, extendBooking, adjustBookingFee };
