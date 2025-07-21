const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  phoneNumber: { type: String, unique: true, required: true },
  otp: { type: String },
  profile: {
    fullName: String,
    phoneNumber: String,
    emergencyContactNumber: String,
    aadharCardPanCard: String,
    address: String,
    email: String,
    isKycVerified: { type: Boolean, default: false },
    isProfileSubmitted : {type :Boolean , default:false},
    kycVerificationDate: Date,
    kycTimeSlot: {type: String},
  },
  isVerified: { type: Boolean, default: false },
 
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("User", userSchema);
