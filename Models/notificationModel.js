const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: false },
  fcmToken: { type: String },
  fcmTokenType: { type: String },
  title: { type: String, required: true },
  body: { type: String, required: true },
  recipients: { type: Array }, // for bulk sends
  status: { type: String, enum: ["sent", "failed"], default: "sent" },
  read: { type: Boolean, default: false },
  type: { type: String, default: "general" },
  notified:{type:Boolean,default:false},
  subscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "UserSubscription", default: null },
  dateId: { type: mongoose.Schema.Types.ObjectId, default: null },
}, { timestamps: true });

module.exports = mongoose.model("notifications", notificationSchema);
