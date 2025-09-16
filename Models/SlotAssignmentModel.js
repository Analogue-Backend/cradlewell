const mongoose = require("mongoose");

const slotAssignmentSchema = new mongoose.Schema({
  subscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "Subscription" },
  packageName: String,
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  userName: { type: String },
  babyId: { type: mongoose.Schema.Types.ObjectId, ref: "Baby" },
  babyName: { type: String },
  timeSlot: { type: String },
  dates: [{
    date: { type: Date, required: false },
    timeSlot: { type: String },
    primaryNurse: { type: mongoose.Schema.Types.ObjectId, ref: "Nurse", default: null },
    primaryNurseName: { type: String },
    backupNurse: { type: mongoose.Schema.Types.ObjectId, ref: "Nurse" },
    backupNurseName: { type: String },
    isCheckInCompleted: { type: Boolean, default: false },
    isCheckoutCompleted: { type: Boolean, default: false },
    checkInOtp: { type: String },
    isEarlyCheckIn: { type: Boolean, default: false },
    isLateCheckIn: { type: Boolean, default: false },
    earlyCheckInReason: { type: String, default: null },
    lateCheckInReason: { type: String, default: null },
    checkOutOtp: { type: String },
    isEarlyCheckOut: { type: Boolean, default: false },
    isLateCheckOut: { type: Boolean, default: false },
    earlyCheckOutReason: { type: String, default: null },
    lateCheckOutReason: { type: String, default: null },
    checkOutTime: { type: String },
    checkInTime: { type: String },
    timeServed: { type: String, default: "0" },
    isPaused: { type: Boolean, default: false },
    isForceCheckin: { type: Boolean },
    forceCheckinTime: { type: String },
    checkoutLocation: {
      latitude: Number,
      longitude: Number
    },
    isForceCheckOut: { type: Boolean },
    forceCheckOutTime: { type: String },
    checkInLocation: {
      latitude: Number,
      longitude: Number
    },
    selfie: { type: String },
    selfie2: { type: String },
    isNurseLeave: { type: Boolean, default: false },
    isNurseCasualLeave: { type: Boolean, default: false },
    isAnotherNurseAssigned: { type: Boolean, default: false },
    isReviewSubmitted: { type: Boolean, default: false },
    checkOutAddress: { type: String, default: "Not Provided" },
    checkInAddress: { type: String, default: "Not Provided" },
    rating: { type: Number, min: 1, max: 5 },
    reviewText: { type: String },
    notificationSent: { type: Boolean, default: false },
  }],


}, { timestamps: true });

module.exports = mongoose.model("SlotAssignment", slotAssignmentSchema);
