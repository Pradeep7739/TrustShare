const express = require('express');
const router = express.Router();
const { getReviews, addReview, deleteReview } = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

router.get('/:itemId',          getReviews);
router.post('/:itemId',         protect, addReview);
router.delete('/:reviewId',     protect, deleteReview);

module.exports = router;
