const { sendPushNotification } = require("../../middlewares/notification");
const notificationModel = require("../../Models/notificationModel");
const subscriptionDeleteRequests = require("../../Models/subscriptionDeleteRequests");
const UserModel = require("../../Models/UserModel");
const UserSubscription = require("../../Models/UserSubscriptionModel")


exports.getCancelSubscriptionRequests = async (req, res) => {
  try {
    const requests = await subscriptionDeleteRequests.find({})
      .populate({
        path: 'subscriptionId',
        select: 'packageName selectedTimeSlot startDate endDate'
      })
      .populate({
        path: 'userId',
        select: 'profile.fullName phoneNumber email'
      }).sort({ _id: -1 });
    res.render('cancelSubscriptionRequests', {
      requests,
      success: req.flash('success'),
      error: req.flash('error')
    });

  } catch (error) {
    console.error("Error fetching cancellation requests:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

exports.approveRequest = async (req, res) => {
  try {
    const request = await subscriptionDeleteRequests.findById(req.params.id);
    if (!request) {
      req.flash("error", "Request not found");
      return res.redirect("/admin/cancelSubscriptionRequests");
    }
    const subscription = await UserSubscription.findByIdAndDelete(request.subscriptionId);
    request.status = "approved";
    request.approvedAt = new Date();
    await request.save();


    const user = await UserModel.findById(request.userId);

    if (user?.fcmToken && user?.fcmTokenType) {
      const title = "Subscription Cancelled";
      const body = `Your subscription ${subscription?.packageName || "Unknown Package"} has been cancelled successfully.`;

      try {
        const response = await sendPushNotification(
          user._id,
          user.fcmToken,
          user.fcmTokenType,
          title,
          body,
          { type: "subscriptionCancelled", subscriptionId: subscription?._id }
        );

        await notificationModel.create({
          title,
          body,
          recipients: [
            {
              userId: user._id,
              fcmToken: user.fcmToken,
              fcmTokenType: user.fcmTokenType,
              responseId: response.responseId || null,
              read: false,
            },
          ],
          status: response.success ? "sent" : "failed",
          type: "subscriptionCancelled",
        });
      } catch (err) {
        console.error("Notification sending failed:", err);
      }
    }
    await subscriptionDeleteRequests.findByIdAndDelete(req.params.id);
    req.flash("success", "Cancellation request approved and user notified!");
    res.redirect("/admin/cancelSubscriptionRequests");

  } catch (err) {
    console.error("Error approving request:", err);
    req.flash("error", "Server error while approving request");
    res.redirect("/admin/cancelSubscriptionRequests");
  }
};

exports.rejectRequest = async (req, res) => {
  try {
    const request = await subscriptionDeleteRequests.findById(req.params.id);
    const { reasonForRejection } = req.body;
    if (!request) {
      req.flash("error", "Request not found");
      return res.redirect("/admin/cancelSubscriptionRequests");
    }
    request.status = "rejected";
    request.reasonForRejection = reasonForRejection;
    request.rejectedAt = new Date();
    await request.save();
    const subscription = await UserSubscription.findById(request.subscriptionId);

    const user = await UserModel.findById(request.userId);
    if (user?.fcmToken && user?.fcmTokenType) {
      const title = " Cancellation Request Rejected";
      const body = `Your cancellation request for subscription ${subscription?.packageName || "Unknown Package"} was rejected.\nReason: ${reasonForRejection || "No reason provided"}`;
      try {
        const response = await sendPushNotification(
          user._id,
          user.fcmToken,
          user.fcmTokenType,
          title,
          body,
          { type: "subscriptionCancelledRejected", subscriptionId: subscription?._id }
        );
        await notificationModel.create({
          title,
          body,
          recipients: [
            {
              userId: user._id,
              fcmToken: user.fcmToken,
              fcmTokenType: user.fcmTokenType,
              responseId: response.responseId || null,
              read: false,
            },
          ],
          status: response.success ? "sent" : "failed",
          type: "subscriptionCancelledRejected",
        });
      } catch (err) {
        console.error("Notification sending failed:", err);
      }
    }
    req.flash("success", "Cancellation request rejected and user notified!");
    res.redirect("/admin/cancelSubscriptionRequests");
  } catch (err) {
    console.error("Error rejecting request:", err);
    req.flash("error", "Server error while rejecting request");
    res.redirect("/admin/cancelSubscriptionRequests");
  }
};