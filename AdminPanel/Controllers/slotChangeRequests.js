const SlotChangeRequest = require("../../Models/SlotChangeRequest");
const Notification = require("../../Models/notificationModel");
const { sendPushNotification } = require("../../middlewares/notification");
const UserModel = require("../../Models/UserModel");
const notificationModel = require("../../Models/notificationModel");
const SlotAssignmentModel = require("../../Models/SlotAssignmentModel");
const { convertUtc } = require("../../util/changeTime");
const { oneHourBeforeNotification } = require("../../schedule_notification/scheduleNotification");
const NurseModel = require("../../Models/NurseModel");
const { generateOtp } = require("../../middlewares/handlers");
const UserSubscription = require('../../Models/UserSubscriptionModel')

const getDateArray = (start, end) => {
  const dateArray = [];

  let currentDate = new Date(start);
  let finalDate = new Date(end);

  // Set to start of day in UTC (so no timezone offset issues)
  currentDate.setUTCHours(0, 0, 0, 0);
  finalDate.setUTCHours(0, 0, 0, 0);

  while (currentDate <= finalDate) {
    dateArray.push(new Date(currentDate)); // this will now be UTC midnight
    currentDate.setUTCDate(currentDate.getUTCDate() + 1);
  }

  return dateArray;
};

exports.getSlotChangeRequests = async (req, res) => {
  try {
    const requests = await SlotChangeRequest.find()
      .populate({
        path: "subscriptionId",
        select: "selectedTimeSlot carePackageId babyId", // include babyId
        populate: [
          {
            path: "carePackageId",
            select: "name"
          },
          {
            path: "babyId",
            select: "name" // 👈 will fetch baby name
          }
        ]
      })
      .populate({
        path: "userId",
        select: "profile.fullName phoneNumber email"
      })
      .sort({ createdAt: -1 });

    res.render("slotChangeRequests", {
      requests,
      success: req.flash("success"),
      error: req.flash("error")
    });
  } catch (err) {
    console.error("Fetch Requests Error:", err);
    res.status(500).send("Server Error");
  }
};


exports.approveSlotChange = async (req, res) => {
  try {

    const { requestId } = req.params;
    const { primaryNurse, backupNurse } = req.body;
    console.log("requestid", requestId)
    const request = await SlotChangeRequest.findById(requestId)
      .populate('subscriptionId');

    if (!request) {
      req.flash("error", "Request not found.");
      return res.redirect("/admin/slotChangeRequests");
    }
    console.log("Approve Slot Change Request:", request);

    const subscription = request.subscriptionId;
    const today = new Date();
    const slotAssignment = await SlotAssignmentModel.findOne({ subscriptionId: subscription._id });

    await SlotAssignmentModel.updateOne(
      { subscriptionId: subscription._id },
      { $pull: { dates: { date: { $gte: today } } } }
    );

    const startDate = today;
    const endDate = subscription.endDate;
    const primaryNurseData = await NurseModel.findById(primaryNurse);
    const backupNurseData = backupNurse ? await NurseModel.findById(backupNurse) : null;

    const dateList = getDateArray(startDate, endDate).map(date => ({
      date,
      timeSlot: request.newTimeSlot,
      primaryNurse,
      primaryNurseName: primaryNurseData?.profile?.fullName || "N/A",
      backupNurse: backupNurse || null,
      backupNurseName: backupNurseData?.profile?.fullName || null,
      isCheckInCompleted: false,
      isCheckoutCompleted: false,
      checkInOtp: generateOtp(),
      checkOutOtp: null
    }));

    slotAssignment.dates = dateList;
    await slotAssignment.save()

    subscription.selectedTimeSlot = request.newTimeSlot;
    subscription.updateSlotCount = (subscription.updateSlotCount || 0) + 1;
    if (subscription.updateSlotCount >= 2) {
      subscription.canUpdateSlot = false;
    }
    await subscription.save();

    await SlotChangeRequest.findByIdAndDelete(requestId);
    const user = await UserModel.findById(subscription.userId);


    // if (user?.fcmToken && user?.fcmTokenType) {
    //   await Promise.all(dateList.map(async (dateTime) => {
    //     const dateStr = dateTime.date instanceof Date
    //       ? dateTime.date.toISOString().split('T')[0]
    //       : dateTime.date.split('T')[0];
    //     const notifyTime = convertUtc(dateStr, dateTime.timeSlot);
    //     await oneHourBeforeNotification(notifyTime, primaryNurseData?._id, subscription._id, user?._id)
    //   }))
    // }


    let title;
    let body;

    if (user?.fcmToken && user?.fcmTokenType) {
      title = "⏰ Slot Change Approved";
      body = `Your slot has been updated to ⏰ ${request.newTimeSlot} starting from 📅 ${today.toDateString()}`;

      const response = await sendPushNotification(
        user._id,
        user.fcmToken,
        user.fcmTokenType,
        title,
        body,
        { type: "slotChangeApproved", role: "user", subscriptionId: subscription._id }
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
        type: "slotChangeApproved",
      });
    }

    req.flash("success", "Slot change approved and nurses reassigned!");
    res.redirect(`/admin/subscription/${subscription._id}`);
  }
  catch (err) {
    console.error("Approve error:", err);
    req.flash("error", "Something went wrong.");
    res.redirect("/admin/slotChangeRequests");
  }
}


exports.rejectSlotChange = async (req, res) => {
  try {
    const { requestId } = req.params;
    const request = await SlotChangeRequest.findById(requestId);
    const { reasonForRejection } = req.body;
    if (!request || request.status !== "pending") {
      req.flash("error", "Invalid or already processed request");
      return res.redirect("/admin/slotChangeRequests");
    }
    request.status = "rejected";
    request.reasonForRejection = reasonForRejection;
    await request.save();
    let title;
    let body;
    const user = await UserModel.findById(request.userId);
    const subscription = await UserSubscription.findById(request.subscriptionId);
    if (user?.fcmToken && user?.fcmTokenType) {
      title = "⏰ Slot Change Rejected";
      body = `Your slot has not been changed. It was rejected by the admin.\nReason: ${reasonForRejection || "No reason provided"}. Please contact support for more info.`;
      const response = await sendPushNotification(
        user._id,
        user.fcmToken,
        user.fcmTokenType,
        title,
        body,
        { type: "slotChangeApproved", role: "user", subscriptionId: subscription._id }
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
        type: "slotChangeApproved",
      });
    }
    req.flash("success", "Slot change request rejected");
    res.redirect("/admin/slotChangeRequests");
  } catch (err) {
    console.error("Reject Slot Change Error:", err);
    req.flash("error", "Something went wrong");
    res.redirect("/admin/slotChangeRequests");
  }
};

