const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { recalculateTrust } = require('../utils/trustScore');
const sendEmail = require('../utils/sendEmail');
const crypto = require('crypto');

const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, college, phone, avatar,
            universityIdUrl, govtIdUrl,
            residentialAddress, permanentAddress } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      res.status(400);
      throw new Error('User already exists');
    }

    const user = await User.create({
      name, email, password, college, phone,
      avatar:            avatar            || '',
      universityIdUrl:   universityIdUrl   || '',
      govtIdUrl:         govtIdUrl         || '',
      residentialAddress: residentialAddress || {},
      permanentAddress:   permanentAddress   || {},
    });

    if (user) {
      // Calculate initial trust score based on documents uploaded
      const trust = await recalculateTrust(user._id);
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        college: user.college,
        phone: user.phone,
        avatar: user.avatar,
        verificationLevel: trust?.verificationLevel ?? user.verificationLevel,
        trustScore: trust?.trustScore ?? user.trustScore,
        token: generateToken(user._id),
      });
    } else {
      res.status(400);
      throw new Error('Invalid user data');
    }
  } catch (error) {
    next(error);
  }
};

const authUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        college: user.college,
        phone: user.phone,
        avatar: user.avatar,
        verificationLevel: user.verificationLevel,
        trustScore: user.trustScore,
        token: generateToken(user._id),
      });
    } else {
      res.status(401);
      throw new Error('Invalid email or password');
    }
  } catch (error) {
    next(error);
  }
};

const getUserProfile = async (req, res, next) => {
  try {
    // Always recalculate so score stays in sync with real activity
    const trust = await recalculateTrust(req.user._id);
    const user  = await User.findById(req.user._id).populate('wishlist');

    if (user) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        college: user.college,
        phone: user.phone,
        avatar: user.avatar,
        verificationLevel: trust?.verificationLevel ?? user.verificationLevel,
        trustScore: trust?.trustScore ?? user.trustScore,
        behaviorStats: user.behaviorStats,
        wishlist: user.wishlist
      });
    } else {
      res.status(404);
      throw new Error('User not found');
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle item in wishlist
// @route   POST /api/users/wishlist
// @access  Private
const toggleWishlist = async (req, res, next) => {
  try {
    const { itemId } = req.body;
    let user = await User.findById(req.user._id);
    
    // Check if itemId exists in wishlist safely
    const inWishlist = user.wishlist && user.wishlist.some(id => id.toString() === itemId);
    
    if (inWishlist) {
      user = await User.findByIdAndUpdate(req.user._id, { $pull: { wishlist: itemId } }, { new: true });
    } else {
      user = await User.findByIdAndUpdate(req.user._id, { $addToSet: { wishlist: itemId } }, { new: true });
    }
    
    const updatedUser = await User.findById(req.user._id).populate('wishlist');
    res.json(updatedUser.wishlist);
  } catch (error) {
    next(error);
  }
};

// @desc    Forgot Password
// @route   POST /api/users/forgotpassword
// @access  Public
const forgotPassword = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email });

    if (!user) {
      res.status(404);
      throw new Error('There is no user with that email');
    }

    // Get reset token
    const resetToken = crypto.randomBytes(20).toString('hex');

    // Hash and set to resetPasswordToken field
    user.resetPasswordToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    // Set expire
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 mins

    await user.save({ validateBeforeSave: false });

    // Create reset url (pointing to the FRONTEND app)
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const resetUrl = `${frontendUrl}/password/reset/${resetToken}`;

    const message = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e1e1e1; border-radius: 10px;">
        <h2 style="color: #333; text-align: center;">TrustShare Password Reset</h2>
        <p>You are receiving this email because you (or someone else) recently requested a password reset for your TrustShare account.</p>
        <p>Please click the button below to reset your password. This link is valid for 10 minutes.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" style="background-color: #6366f1; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">Reset Password</a>
        </div>
        <p>If you did not request this, please ignore this email and your password will remain unchanged.</p>
        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="font-size: 12px; color: #777;">TrustShare Team • Your trusted peer-to-peer rental marketplace</p>
      </div>
    `;

    try {
      await sendEmail({
        email:   user.email,
        subject: 'TrustShare Password Reset',
        message: message,
      });

      res.status(200).json({ success: true, message: 'Email sent' });
    } catch (error) {
      user.resetPasswordToken  = undefined;
      user.resetPasswordExpire = undefined;

      await user.save({ validateBeforeSave: false });

      res.status(500);
      throw new Error('Email could not be sent');
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Reset Password
// @route   PUT /api/users/resetpassword/:token
// @access  Public
const resetPassword = async (req, res, next) => {
  try {
    // Get hashed token
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      res.status(400);
      throw new Error('Invalid token or token has expired');
    }

    // Set new password
    user.password = req.body.password;
    user.resetPasswordToken  = undefined;
    user.resetPasswordExpire = undefined;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password reset successful',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users (Admin only)
// @route   GET /api/users
// @access  Private/Admin
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({}).select('-password');
    res.json(users);
  } catch (error) {
    next(error);
  }
};

// @desc    Update user verification level (Admin only)
// @route   PATCH /api/users/:id/verify
// @access  Private/Admin
const updateUserVerification = async (req, res, next) => {
  try {
    const { verificationLevel } = req.body;
    const user = await User.findById(req.params.id);

    if (user) {
      user.verificationLevel = verificationLevel;
      const updatedUser = await user.save();
      res.json(updatedUser);
    } else {
      res.status(404);
      throw new Error('User not found');
    }
  } catch (error) {
    next(error);
  }
};

module.exports = { 
  registerUser, 
  authUser, 
  getUserProfile, 
  toggleWishlist, 
  forgotPassword, 
  resetPassword,
  getUsers,
  updateUserVerification
};
