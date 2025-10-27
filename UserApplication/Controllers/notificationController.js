const Notification = require("../../Models/notificationModel");
const mongoose = require("mongoose");

exports.getNotificationsByUser = async (req, res) => {
  try {
    const userId = req.userId;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid userId" });
    }
    const notifications = await Notification.find(
      { "recipients.userId": new mongoose.Types.ObjectId(userId) },
      {
        title: 1,
        body: 1,
        createdAt: 1,
        type: 1,
        subscriptionId: 1,  
        dateId: 1,         
        recipients: { $elemMatch: { userId: new mongoose.Types.ObjectId(userId) } }
      }
    ).sort({ createdAt: -1 });

    const userNotifications = notifications.map(n => ({
      id: n._id,
      title: n.title,
      body: n.body,
      read: n.recipients[0]?.read ?? n.read ?? false,
      createdAt: n.createdAt,
      type: n.type || "general",
      subscriptionId: n.subscriptionId ?? null, 
      dateId: n.dateId ?? null                  
    }));

    const unreadCount = userNotifications.filter(n => !n.read).length;

    res.status(200).json({
      message: "Notifications fetched successfully",
      count: unreadCount,
      notifications: userNotifications
    });

  } catch (err) {
    console.error("Error fetching notifications:", err.message);
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};


exports.deleteNotification = async (req, res) => {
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
      { _id: notificationId },
      { $pull: { recipients: { userId: new mongoose.Types.ObjectId(userId) } } },
      { new: true }
    );

    if (!updatedNotification) {
      return res.status(404).json({ message: "Notification not found" });
    }
    if (updatedNotification.recipients.length === 0) {
      await Notification.findByIdAndDelete(notificationId);
    }

    res.status(200).json({
      message: "Notification deleted successfully"
    });
  } catch (err) {
    console.error("Error deleting notification:", err.message);
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};



// exports.markAllNotificationsAsRead = async (req, res) => {
//   try {
//     const userId = req.userId;
//     console.log("iuiugiuhiu",userId);

//     if (!mongoose.Types.ObjectId.isValid(userId)) {
//       return res.status(400).json({ message: "Invalid userId" });
//     }

//     const result = await Notification.updateMany(
//       { "recipients.userId": new mongoose.Types.ObjectId(userId), "recipients.read": false },
//       { $set: { "recipients.$.read": true } }
//     );
//     console.log("lkjoijeroitoijrtigjrtjiortjgioyrtjyhoi",result)

//     if (result.modifiedCount === 0) {
//       return res.status(200).json({
//         modifiedCount: 0
//       });
//     }

//     res.status(200).json({
//       message: "All unread notifications marked as read for this user",
//       modifiedCount: result.modifiedCount
//     });
//   } catch (err) {
//     console.error("Error marking notifications as read:", err.message);
//     res.status(500).json({ message: "Server Error", error: err.message });
//   }
// };





exports.markAllNotificationsAsRead = async (req, res) => {
  try {
    const userId = req.userId;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid userId" });
    }

    const objectUserId = new mongoose.Types.ObjectId(userId);

    const result = await Notification.updateMany(
      { "recipients.userId": objectUserId },
      { $set: { "recipients.$[elem].read": true } },
      { arrayFilters: [{ "elem.userId": objectUserId, "elem.read": { $ne: true } }] }
    );

    return res.status(200).json({
      message: "Marked unread notifications as read for this user",
      matchedCount: result.matchedCount ?? result.n,   
      modifiedCount: result.modifiedCount ?? result.nModified
    });
  } catch (err) {
    console.error("Error marking notifications as read:", err);
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};
