const Notification = require("../../Models/notificationModel");
const mongoose = require("mongoose");

exports.getNotificationsByUser = async (req, res) => {
  try {
    const nurseId = req.nurseId;
    console.log("User ID from token:", nurseId);

    if (!mongoose.Types.ObjectId.isValid(nurseId)) {
      return res.status(400).json({ message: "Invalid userId" });
    }

    const notifications = await Notification.find(
      { "recipients.userId": new mongoose.Types.ObjectId(nurseId) },
      {
        title: 1,
        body: 1,
        createdAt: 1,
        type: 1,
        recipients: { $elemMatch: { userId: new mongoose.Types.ObjectId(nurseId) } }
      }
    ).sort({ createdAt: -1 });



    const userNotifications = notifications.map(n => ({
      id: n._id,                     // include notification id
      title: n.title,
      body: n.body,
      read: n.recipients[0]?.read || false,
      createdAt: n.createdAt,
      type: n.type || "general"
    }));

    res.status(200).json({
      message: "Notifications fetched successfully",
      count: userNotifications.length,
      notifications: userNotifications
    });
  } catch (err) {
    console.error("Error fetching notifications:", err.message);
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};


exports.markAllNotificationsAsRead = async (req, res) => {
  try {
    const nurseId = req.nurseId;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid userId" });
    }

    const result = await Notification.updateMany(
      { "recipients.userId": new mongoose.Types.ObjectId(nurseId), "recipients.read": false },
      { $set: { "recipients.$.read": true } }
    );

    if (result.modifiedCount === 0) {
      return res.status(200).json({
        modifiedCount: 0
      });
    }

    res.status(200).json({
      message: "All unread notifications marked as read for this user",
      modifiedCount: result.modifiedCount
    });
  } catch (err) {
    console.error("Error marking notifications as read:", err.message);
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};
