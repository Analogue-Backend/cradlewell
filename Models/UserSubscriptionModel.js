const mongoose = require("mongoose");

const userSubscriptionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  carePackageId: { type: mongoose.Schema.Types.ObjectId, ref: "CarePackage", required: true },
  packageName: String,
  babyId: { type: mongoose.Schema.Types.ObjectId, ref: "Baby", required: true },
  selectedTimeSlot: { type: String, required: true },

  isTrial: { type: Boolean, default: false },
  duration: { type: Number, required: true }, // 1 for trial, 15/30 for paid

  startDate: { type: Date, required: true },
  endDate: { type: Date },

  paymentStatus: { type: String, enum: ["pending", "paid", "cancelled"], default: "pending" },
  amountPaid: { type: Number, default: 0 },
  amountInRupees: { type: Number },

  razorpayOrderId: { type: String },
  razorpayPaymentId: { type: String },

  subscribedAt: { type: Date },
  isNurseAssigned: { type: Boolean, default: false },
  pauseDates: [{
    date: { type: Date, required: true },
    reason: { type: String, required: true }
  }],
  pauseButton: { type: Boolean, default: true },
  updateSlotCount: { type: Number, default: 0 },
  canUpdateSlot: { type: Boolean, default: true },
  canUpdateNurseVisit: { type: Boolean, default: true  },
  canUpdateNurseVisitCount:{ type: Number, default: 0 },

  expiresAt: { type: Date },

  perDayPrice: { type: Number },
  baseAmount: { type: Number },
  gstPercent: { type: Number },
  gstAmount: { type: Number },
  totalAmount: { type: Number },
}, { timestamps: true });

module.exports = mongoose.model("UserSubscription", userSubscriptionSchema);
