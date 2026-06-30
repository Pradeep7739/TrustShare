const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone:    { type: String },
  college:  { type: String },
  avatar:   { type: String, default: '' },
  universityIdUrl: { type: String },
  govtIdUrl:       { type: String },
  residentialAddress: {
    street: { type: String },
    city:   { type: String },
    state:  { type: String },
    pinCode:{ type: String },
  },
  permanentAddress: {
    street: { type: String },
    city:   { type: String },
    state:  { type: String },
    pinCode:{ type: String },
  },
  verificationLevel: { 
    type: Number, 
    default: 0, // 0: Unverified, 1: Email Verified, 2: ID Verified
    enum: [0, 1, 2]
  },
  trustScore: { type: Number, default: 100 },
  idDocumentUrl: { type: String },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  behaviorStats: {
    lateReturns: { type: Number, default: 0 },
    responseTimeMs: { type: Number, default: 0 },
    cancellations: { type: Number, default: 0 },
    successfulRentals: { type: Number, default: 0 },
  },
  riskStatus: {
    type: String,
    enum: ['Normal', 'Under Review', 'High Risk'],
    default: 'Normal'
  },
  wishlist: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item'
  }],
  resetPasswordToken:  { type: String },
  resetPasswordExpire: { type: Date },
}, { timestamps: true });

// Password hashing
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Trust score calculation method
userSchema.methods.calculateTrustScore = function () {
  let score = 100;
  score += (this.behaviorStats.successfulRentals * 2);
  score -= (this.behaviorStats.cancellations * 2);
  score -= (this.behaviorStats.lateReturns * 5); // penalty for late return
  this.trustScore = Math.max(0, score);
  return this.trustScore;
};

module.exports = mongoose.model('User', userSchema);
