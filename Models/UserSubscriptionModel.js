const mongoose = require("mongoose");

const userSubscriptionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  carePackageId: { type: mongoose.Schema.Types.ObjectId, ref: "CarePackage", required: true },
  selectedTimeSlot: { type: String, required: true },
  startDate: {type: String},
  endDate: {type: String},
  babyId: { type: mongoose.Schema.Types.ObjectId, ref: "Baby", required: true },
  isTrial: { type: Boolean, default: false },
  paymentStatus: { type: String, enum: ["pending", "paid", "failed"], default: "pending" },
  subscribedAt: { type: Date, default: Date.now },
  duration:{type:Number},
  expiresAt: Date,
});

module.exports = mongoose.model("UserSubscription", userSubscriptionSchema);
