const Review = require('../models/Review');
const Item   = require('../models/Item');
const { recalculateTrust } = require('../utils/trustScore');

// GET /api/reviews/:itemId  – fetch all reviews for an item
const getReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ itemId: req.params.itemId })
      .populate('userId', 'name avatar trustScore')
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) { next(err); }
};

// POST /api/reviews/:itemId  – add / update review (logged-in user)
const addReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    if (!rating || !comment) {
      res.status(400); throw new Error('Rating and comment are required');
    }

    // Upsert: one review per user per item
    const review = await Review.findOneAndUpdate(
      { itemId: req.params.itemId, userId: req.user._id },
      { rating, comment },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    await review.populate('userId', 'name avatar trustScore');

    // Recalculate the item owner's trust score
    const item = await Item.findById(req.params.itemId).select('ownerId');
    if (item) await recalculateTrust(item.ownerId);

    res.status(201).json(review);
  } catch (err) { next(err); }
};

// DELETE /api/reviews/:reviewId  – delete own review
const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.reviewId);
    if (!review) { res.status(404); throw new Error('Review not found'); }
    if (review.userId.toString() !== req.user._id.toString()) {
      res.status(403); throw new Error('Not authorised');
    }
    await review.deleteOne();
    res.json({ message: 'Review deleted' });
  } catch (err) { next(err); }
};

module.exports = { getReviews, addReview, deleteReview };
