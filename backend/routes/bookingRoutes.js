const express = require('express');
const router = express.Router();
const { createBooking, getMyBookings, getBookingById, getAllBookings, updateBookingStatus, cancelBooking, processCheckout, extendBooking, adjustBookingFee } = require('../controllers/bookingController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/').post(protect, createBooking).get(protect, admin, getAllBookings);
router.route('/my').get(protect, getMyBookings);
router.route('/:id').get(protect, getBookingById);
router.patch('/:id/status', protect, updateBookingStatus);
router.patch('/:id/cancel', protect, cancelBooking);
router.post('/:id/checkout', protect, processCheckout);
router.patch('/:id/extend', protect, extendBooking);
router.patch('/:id/adjust-fee', protect, adjustBookingFee);

module.exports = router;
