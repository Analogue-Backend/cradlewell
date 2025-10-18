const UserSubscription = require("../../Models/UserSubscriptionModel");
const SlotAssignment = require("../../Models/SlotAssignmentModel");
const Booking = require("../../Models/Booking")
const NurseModel = require("../../Models/NurseModel");
const { generateOtp } = require("../../middlewares/handlers");
const adminNotificationModel = require("../../Models/adminNotificationModel");
const notificationModel = require("../../Models/notificationModel");
const User = require("../../Models/UserModel")
const { sendPushNotification } = require("../../middlewares/notification");
const CarePackageModel = require("../../Models/CarePackageModel");

const getDateArray = (start, end) => {
  const dateArray = [];

  let currentDate = new Date(start);
  let finalDate = new Date(end);
  currentDate.setUTCHours(0, 0, 0, 0);
  finalDate.setUTCHours(0, 0, 0, 0);

  while (currentDate <= finalDate) {
    dateArray.push(new Date(currentDate));
    currentDate.setUTCDate(currentDate.getUTCDate() + 1);
  }

  return dateArray;
};


exports.pauseSubscription = async (req, res) => {
  try {
    const { subscriptionId } = req.params;
    const { pauseDates, reason } = req.body;
    if (!pauseDates || !Array.isArray(pauseDates) || pauseDates.length === 0) {
      return res.status(400).json({ message: "Pause dates are required" });
    }
    if (!reason || typeof reason !== "string" || reason.trim() === "") {
      return res.status(400).json({ message: "Pause reason is required" });
    }
    const subscription = await UserSubscription.findById(subscriptionId);
    if (!subscription) {
      return res.status(404).json({ message: "Subscription not found" });
    }
    const carePackage = await CarePackageModel.findById(subscription.carePackageId);
    if (!carePackage) {
      return res.status(404).json({ message: "Care package not found" });
    }
    const maxPauseCount = parseInt(carePackage.pauseCount) || 3;

    const startDate = new Date(subscription.startDate);
    const currentEndDate = new Date(subscription.endDate);
    const alreadyPausedCount = subscription.pauseDates.length;

    if (alreadyPausedCount >= maxPauseCount) {
      return res.status(400).json({ message: "Pause limit reached (3 days max)" });
    }

    let parsedPauseDates = pauseDates.map(d => ({
      date: new Date(d),
      reason
    })).filter(entry => entry.date >= startDate && entry.date <= currentEndDate);

    const existingPauseTimestamps = subscription.pauseDates.map(
      d => new Date(d.date).getTime()
    );
    parsedPauseDates = parsedPauseDates.filter(
      entry => !existingPauseTimestamps.includes(entry.date.getTime())
    );

    if (parsedPauseDates.length === 0) {
      return res.status(400).json({ message: "This days are already paused select another days to pause" });
    }

    const duplicateDates = pauseDates.filter(d =>
      existingPauseTimestamps.includes(new Date(d).getTime())
    );

    if (duplicateDates.length > 0) {
      return res.status(400).json({ message: "Same pause dates cannot be paused" });
    }

    const totalAfterThisPause = alreadyPausedCount + parsedPauseDates.length;
    if (totalAfterThisPause > maxPauseCount) {
      const allowed = maxPauseCount - alreadyPausedCount;
      parsedPauseDates = parsedPauseDates.slice(0, allowed);
    }
    subscription.pauseDates.push(...parsedPauseDates);
    subscription.isPaused = true;
    const extraDays = parsedPauseDates.length;
    const newEndDate = new Date(currentEndDate);
    newEndDate.setDate(newEndDate.getDate() + extraDays);
    subscription.endDate = newEndDate;
    subscription.pauseButton = subscription.pauseDates.length < 3;
    await subscription.save();
    const slotAssignment = await SlotAssignment.findOne({ subscriptionId: subscription._id });
    if (!slotAssignment) {
      return res.status(404).json({ message: "Slot assignment not found" });
    }

    const nurseId = slotAssignment.dates.find(d => d.primaryNurse)?.primaryNurse;
    if (!nurseId) {
      return res.status(404).json({ message: "No nurse assigned to this subscription" });
    }
    const primaryNurseData = await NurseModel.findById(nurseId);
    const existingDates = new Set(
      slotAssignment.dates.map(d => new Date(d.date).getTime())
    );

    const dateList = getDateArray(currentEndDate, subscription.endDate)
      .filter(date => !existingDates.has(date.getTime()))
      .map(date => ({
        date,
        timeSlot: subscription.selectedTimeSlot,
        primaryNurse: nurseId,
        primaryNurseName: primaryNurseData?.profile?.fullName || "N/A",
        backupNurse: null,
        backupNurseName: null,
        isCheckInCompleted: false,
        isCheckoutCompleted: false,
        checkInOtp: generateOtp(),
        checkOutOtp: null
      }));

    slotAssignment.dates.push(...dateList);
    const pauseDateTimestamps = parsedPauseDates.map(p => p.date.getTime());
    slotAssignment.dates = slotAssignment.dates.map(slot => {
      if (pauseDateTimestamps.includes(new Date(slot.date).getTime())) {
        return {
          ...slot.toObject(),
          primaryNurse: null,
          primaryNurseName: null,
          backupNurse: null,
          backupNurseName: null,
          checkInOtp: null,
          checkOutOtp: null,
          isCheckInCompleted: false,
          isCheckoutCompleted: false,
          isEarlyCheckIn: false,
          isLateCheckIn: false,
          earlyCheckInReason: null,
          lateCheckInReason: null,
          isEarlyCheckOut: false,
          isLateCheckOut: false,
          earlyCheckOutReason: null,
          lateCheckOutReason: null,
          timeServed: "0",
          isPaused: true,
          isNurseLeave: false,
          isAnotherNurseAssigned: false
        };
      }
      return slot;
    });

    await slotAssignment.save();
    const bookingDoc = await Booking.findOne({ nurseId });
    if (bookingDoc) {
      for (const entry of parsedPauseDates) {
        const bookingEntry = bookingDoc.bookings.find(
          b => b.date.toISOString().split("T")[0] === entry.date.toISOString().split("T")[0]
        );

        if (bookingEntry) {
          bookingEntry.status = "paused";
        } else {
          bookingDoc.bookings.push({
            date: entry.date,
            timeSlot: subscription.selectedTimeSlot,
            status: "paused"
          });
        }
      }
      await bookingDoc.save();
    }

    const userId = subscription.userId;
    const user = await User.findById(userId);
    const pauseDatesStr = parsedPauseDates
      .map(d => `${d.date.toISOString().split("T")[0]} (Reason: ${d.reason})`)
      .join(", ");

    await adminNotificationModel.create({
      userId,
      title: "Service Paused",
      description: `User has requested to pause the service for the following date(s): ${pauseDatesStr}. Please review.`,
      type: "pause"
    });

    if (primaryNurseData?.fcmToken && primaryNurseData?.fcmTokenType) {
      const title = "Subscription Paused";
      const body = `User (${user?.profile?.fullName || "N/A"}) has paused the service for: ${pauseDatesStr}. Please take note.`;

      const response = await sendPushNotification(
        primaryNurseData._id,
        primaryNurseData.fcmToken,
        primaryNurseData.fcmTokenType,
        title,
        body,
        { type: "subscriptionPause", role: "nurse", subscriptionId }
      );

      await notificationModel.create({
        title,
        body,
        recipients: [
          {
            userId: primaryNurseData._id,
            fcmToken: primaryNurseData.fcmToken,
            fcmTokenType: primaryNurseData.fcmTokenType,
            responseId: response.responseId || null,
            read: false,
          },
        ],
        status: response.success ? "sent" : "failed",
        type: "subscriptionPause",
      });
    }


    return res.status(200).json({
      message: "Service paused successfully",
      pauseDates: subscription.pauseDates,
      newEndDate: subscription.endDate,
      pauseButton: subscription.pauseButton
    });


  } catch (error) {
    console.error("Pause Service Error:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};












