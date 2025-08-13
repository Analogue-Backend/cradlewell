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
    date: { type: Date, required: true },
    timeSlot: { type: String },
    primaryNurse: { type: mongoose.Schema.Types.ObjectId, ref: "Nurse", required: true },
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
    timeServed : {type : String, default: "0"},
    isForceCheckin: { type: Boolean },
    forceCheckinTime: { type: String },
    checkoutLocation: {
      latitude: Number,
      longitude: Number
    },
    selfie: { type: String },
    isNurseLeave: { type: Boolean, default: false },
    isAnotherNurseAssigned: { type: Boolean, default: false },

    rating: { type: Number, min: 1, max: 5 },
    reviewText: { type: String },
  }],
  // primaryNurse: { type: mongoose.Schema.Types.ObjectId, ref: "Nurse", required: true },
  // primaryNurseName: { type: String },

  // backupNurse: { type: mongoose.Schema.Types.ObjectId, ref: "Nurse" },
  // backupNurseName: { type: String },

}, { timestamps: true });

module.exports = mongoose.model("SlotAssignment", slotAssignmentSchema);
