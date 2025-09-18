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
      id: n._id,                     
      title: n.title,
      body: n.body,
      read: n.recipients[0]?.read || false,
      createdAt: n.createdAt,
      type: n.type || "general"
    }));

    const unreadCount = userNotifications.filter(n => !n.read).length;

    res.status(200).json({
      message: "Notifications fetched successfully",
      totalCount: userNotifications.length,
      unreadCount,             // only unread notifications count
      notifications: userNotifications
    });
  } catch (err) {
    console.error("Error fetching notifications:", err.message);
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};




exports.markNotificationAsRead = async (req, res) => {
  try {
    const nurseId = req.nurseId;  
    const { notificationId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(nurseId)) {
      return res.status(400).json({ message: "Invalid nurseId" });
    }
    if (!mongoose.Types.ObjectId.isValid(notificationId)) {
      return res.status(400).json({ message: "Invalid notificationId" });
    }

    const updatedNotification = await Notification.findOneAndUpdate(
      { _id: notificationId, "recipients.userId": new mongoose.Types.ObjectId(nurseId) },
      { $set: { "recipients.$.read": true } },
      { new: true }
    );

    if (!updatedNotification) {
      return res.status(404).json({ message: "Notification not found for this user" });
    }

    // Find the specific recipient object for this nurse
    const recipient = updatedNotification.recipients.find(r => 
      r.userId.toString() === nurseId.toString()
    );

    res.status(200).json({
      message: "Notification marked as read",
      notification: {
        id: updatedNotification._id,
        title: updatedNotification.title,
        body: updatedNotification.body,
        read: recipient?.read || false,
        createdAt: updatedNotification.createdAt,
        type: updatedNotification.type || "general"
      }
    });
  } catch (err) {
    console.error("Error marking notification as read:", err.message);
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};

