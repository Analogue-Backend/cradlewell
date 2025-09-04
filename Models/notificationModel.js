const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: false }, // ⬅️ make optional
  fcmToken: { type: String },
  fcmTokenType: { type: String },
  title: { type: String, required: true },
  body: { type: String, required: true },
  data: { type: Object },
  babyName: { type: String },
  recipients: { type: Array }, // for bulk sends
  status: { type: String, enum: ["sent", "failed"], default: "sent" },
  type: { type: String, default: "user" }, // "user" or "home"
  read: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model("notifications", notificationSchema);
