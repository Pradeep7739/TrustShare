const User    = require('../models/User');
const Booking = require('../models/Booking');
const Review  = require('../models/Review');

/**
 * Recalculate trust score and verification level for a user.
 * Call this after any significant event: registration, booking completion,
 * booking cancellation, or review received.
 *
 * Score breakdown (max 100):
 *   Profile completeness    → up to 40 pts
 *   Completed rentals       → +5 each, max 30 pts
 *   Good reviews (≥4 stars) → +2 each, max 20 pts
 *   Cancellations           → -5 each (floor 0)
 *   Disputed (Damage)       → -10 each (floor 0)
 *
 * Verification level:
 *   0 = Unverified
 *   1 = Documents submitted (university ID + govt ID uploaded)
 *   2 = Verified  (level 1 + at least 1 completed booking)
 */
const recalculateTrust = async (userId) => {
  const user = await User.findById(userId);
  if (!user) return;

  let score = 0;

  // ── 1. Profile completeness (max 40) ─────────────────────────────
  if (user.avatar)        score += 10;
  if (user.universityIdUrl) score += 10;
  if (user.govtIdUrl)     score += 10;
  const hasResAddr = user.residentialAddress?.city && user.residentialAddress?.street;
  const hasPermAddr= user.permanentAddress?.city   && user.permanentAddress?.street;
  if (hasResAddr)  score += 5;
  if (hasPermAddr) score += 5;

  // ── 2. Completed rentals (max 30, +5 each) ───────────────────────
  const completedAsRenter = await Booking.countDocuments({ renterId: userId, status: 'Completed' });
  const completedAsOwner  = await Booking.countDocuments({ ownerId:  userId, status: 'Completed' });
  const rentalBonus = Math.min((completedAsRenter + completedAsOwner) * 5, 30);
  score += rentalBonus;

  // ── 3. Good reviews received (max 20, +2 each) ───────────────────
  // Reviews on items owned by this user
  const Item = require('../models/Item');
  const ownedItemIds = await Item.find({ ownerId: userId }).select('_id');
  const goodReviews  = await Review.countDocuments({
    itemId: { $in: ownedItemIds.map(i => i._id) },
    rating: { $gte: 4 },
  });
  score += Math.min(goodReviews * 2, 20);

  // ── 4. Penalties ──────────────────────────────────────────────────
  const cancellations = await Booking.countDocuments({ renterId: userId, status: 'Cancelled' });
  const disputes      = await Booking.countDocuments({ renterId: userId, status: 'Disputed' });
  
  score -= cancellations * 5;
  score -= disputes * 10;

  // Clamp 0–100
  score = Math.max(0, Math.min(100, score));

  // ── Verification level ────────────────────────────────────────────
  let level = 0;
  if (user.universityIdUrl && user.govtIdUrl) level = 1;
  if (level === 1 && completedAsRenter >= 1)  level = 2;

  // ── Behavior stats ────────────────────────────────────────────────
  user.behaviorStats = {
    successfulRentals: completedAsRenter,
    cancellations:     cancellations,
    lateReturns:       user.behaviorStats?.lateReturns || 0,
    responseTimeMs:    user.behaviorStats?.responseTimeMs || 0,
  };
  user.trustScore        = score;
  user.verificationLevel = level;
  await user.save();

  return { trustScore: score, verificationLevel: level };
};

module.exports = { recalculateTrust };
