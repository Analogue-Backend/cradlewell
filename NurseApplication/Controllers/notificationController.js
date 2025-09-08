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

    if (!notifications.length) {
      return res.status(404).json({ message: "No notifications found" });
    }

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



exports.markNotificationAsRead = async (req, res) => {
  try {
    const userId = req.userId;
    const { notificationId } = req.params; 

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid userId" });
    }
    if (!mongoose.Types.ObjectId.isValid(notificationId)) {
      return res.status(400).json({ message: "Invalid notificationId" });
    }

    const updatedNotification = await Notification.findOneAndUpdate(
      { _id: notificationId, "recipients.userId": userId },
      { $set: { "recipients.$.read": true } },
      { new: true }
    );

    if (!updatedNotification) {
      return res.status(404).json({ message: "Notification not found for this user" });
    }

    res.status(200).json({
      message: "Notification marked as read",
      notification: {
        title: updatedNotification.title,
        body: updatedNotification.body,
        read: true
      }
    });
  } catch (err) {
    console.error("Error marking notification as read:", err.message);
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};
