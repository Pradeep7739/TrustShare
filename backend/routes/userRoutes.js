const express = require('express');
const router = express.Router();
const { registerUser, authUser, getUserProfile, toggleWishlist, forgotPassword, resetPassword, getUsers, updateUserVerification } = require('../controllers/userController');
const { protect, admin } = require('../middleware/authMiddleware');

router.post('/register', registerUser);
router.post('/login', authUser);
router.route('/profile').get(protect, getUserProfile);
router.post('/wishlist', protect, toggleWishlist);
router.post('/forgotpassword', forgotPassword);
router.put('/resetpassword/:token', resetPassword);

// Admin Routes
router.route('/').get(protect, admin, getUsers);
router.route('/:id/verify').patch(protect, admin, updateUserVerification);

module.exports = router;
