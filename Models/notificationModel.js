const mongoose = require("mongoose");

const notificationsSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
    fcmToken: { type: String },
    fcmTokenType:{type: String},
    title: { type: String, required: true },
    body: { type: String, required: true },
    data: { type: Object, required: true },
    babyName: { type: String },
  },
  { timestamps: true }
);

const notifications = mongoose.model("notifications", notificationsSchema);
module.exports = notifications;
