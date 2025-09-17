const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: false },
  title: { type: String, required: true },
  description: { type: String, required: false },
  read: { type: Boolean, default: false },
  date: { type: Date, default: new Date() },
  type: { type: String, default: "general" },
  subscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "UserSubscription", default: null },
  dateId: { type: mongoose.Schema.Types.ObjectId, default: null },
}, { timestamps: true });

module.exports = mongoose.model("adminNotifications", notificationSchema);
