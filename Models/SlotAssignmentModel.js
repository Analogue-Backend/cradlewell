const mongoose = require("mongoose");

const slotAssignmentSchema = new mongoose.Schema({
  subscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "Subscription" },
  packageName: String,
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  userName:{type: String},
  babyId: { type: mongoose.Schema.Types.ObjectId, ref: "Baby" },
  babyName:{type: String},
  timeSlot: { type: String },
   dates: [{
    date: { type: Date, required: true },
    timeSlot: { type: String },
    isCheckInCompleted: { type: Boolean, default: false },
    isCheckoutCompleted: { type: Boolean, default: false },
    checkInOtp: { type: String },
    checkOutOtp: { type: String },
    isEarlyCheckIn: { type: Boolean, default: false },
    earlyCheckInReason: { type: String, default: null },
    checkOutTime:{ type: Date },
    checkInTime: { type: Date },
    rating: { type: Number, min: 1, max: 5 },
    reviewText: { type: String },
  }],
  primaryNurse: { type: mongoose.Schema.Types.ObjectId, ref: "Nurse", required: true },
  primaryNurseName:{type:String},

  backupNurse: { type: mongoose.Schema.Types.ObjectId, ref: "Nurse" },
  backupNurseName:{type:String},
 
}, { timestamps: true });

module.exports = mongoose.model("SlotAssignment", slotAssignmentSchema);
