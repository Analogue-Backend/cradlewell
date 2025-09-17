const SlotAssignment = require('../../Models/SlotAssignmentModel');
const moment = require('moment');
const UserSubscription = require("../../Models/UserSubscriptionModel")
const { generateOtp } = require("../../middlewares/handlers");
const leaveRequest = require('../../Models/leaveRequest');
const { sendPushNotification } = require("../../middlewares/notification");
const notificationModel = require("../../Models/notificationModel");
const NurseModel = require('../../Models/NurseModel');

function parseDuration(durationStr) {
  if (!durationStr) return 0;
  const hoursMatch = durationStr.match(/(\d+)h/);
  const minutesMatch = durationStr.match(/(\d+)m/);
  const hours = hoursMatch ? parseInt(hoursMatch[1]) : 0;
  const minutes = minutesMatch ? parseInt(minutesMatch[1]) : 0;
  return hours * 60 + minutes;
}

// ✅ Helper: 150 -> "2h 30m"
function formatDuration(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
}

exports.getSummaryCard = async (req, res) => {
  const nurseId = req.nurseId;
  const today = moment().startOf("day");
  const tomorrow = moment(today).add(1, "day");

  try {
    // Fetch all slots for this nurse
    const slots = await SlotAssignment.find({
      "dates.primaryNurse": nurseId
    });

    let todayAppointments = 0;
    let todayAttendanceMinutes = 0;
    let weeklyAttendanceMinutes = 0;

    const weekStart = moment().startOf("isoWeek");
    const weekEnd = moment().endOf("isoWeek");

    slots.forEach(slot => {
      slot.dates.forEach(dateEntry => {
        const date = moment(dateEntry.date);

        if (!date.isValid()) return;

        const isCompleted =
          dateEntry.isCheckInCompleted && dateEntry.isCheckoutCompleted;

        //  Use timeServed instead of parsing timeSlot
        const duration = parseDuration(dateEntry.timeServed);

        if (date.isSame(today, "day")) {
          todayAppointments++;
          if (isCompleted) todayAttendanceMinutes += duration;
        }

        if (isCompleted && date.isBetween(weekStart, weekEnd, null, "[]")) {
          weeklyAttendanceMinutes += duration;
        }
      });
    });

    return res.status(200).json({
      todaySlotCount: todayAppointments,
      attendanceHoursToday: formatDuration(todayAttendanceMinutes),
      attendanceHoursThisWeek: formatDuration(weeklyAttendanceMinutes)
    });
  } catch (err) {
    console.error("Error in getSummaryCard:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

exports.getTodaysSlots = async (req, res) => {
  try {
    const nurseId = req.nurseId;

    const todayStart = moment().startOf("day").toDate();
    const todayEnd = moment().endOf("day").toDate();

    // Get slots for today where the nurse is the primary nurse
    const nurseSlots = await SlotAssignment.find({
      dates: {
        $elemMatch: {
          date: { $gte: todayStart, $lte: todayEnd },
          primaryNurse: nurseId,
        },
      },
    })
      .populate("userId", "profile phoneNumber")
      .lean();

    const userIds = nurseSlots.map((slot) => slot.userId?._id).filter(Boolean);

    // Fetch subscriptions for these users
    const subscriptions = await UserSubscription.find({
      userId: { $in: userIds },
      paymentStatus: "paid",
    })
      .select("_id userId")
      .lean();

    const subscriptionMap = {};
    subscriptions.forEach((sub) => {
      subscriptionMap[sub.userId.toString()] = sub._id;
    });

    //  Fetch leave requests for today's nurse slots
    const dateIds = nurseSlots.flatMap((slot) =>
      slot.dates
        .filter(
          (dateObj) =>
            moment(dateObj.date).isBetween(todayStart, todayEnd, null, "[]") &&
            String(dateObj.primaryNurse) === String(nurseId)
        )
        .map((dateObj) => dateObj._id)
    );

    const leaveRequests = await leaveRequest.find({
      nurseId,
      dateId: { $in: dateIds },
    })
      .select("dateId status")
      .lean();


    const leaveMap = {};
    leaveRequests.forEach((leave) => {
      leaveMap[leave.dateId.toString()] = leave.status;
    });

    console.log(leaveRequests)

    // Prepare response
    const todaySlots = nurseSlots.flatMap((slot) => {
      const todayDateEntry = slot.dates.find(
        (dateObj) =>
          moment(dateObj.date).isBetween(todayStart, todayEnd, null, "[]") &&
          String(dateObj.primaryNurse) === String(nurseId)
      );

      if (!todayDateEntry) return [];

      return {
        userName: slot.userId?.profile?.fullName || "N/A",
        packageName: slot.packageName || "N/A",
        timeSlot: todayDateEntry.timeSlot || "N/A",
        date: todayDateEntry.date || null,
        dateId: todayDateEntry._id || null,
        // Take from root, not from `dates`
        babyId: slot.babyId || null,
        babyName: slot.babyName || null,
        isCheckInCompleted: todayDateEntry.isCheckInCompleted,
        isCheckoutCompleted: todayDateEntry.isCheckoutCompleted,
        isForceCheckin: todayDateEntry.isForceCheckin,
        address: slot.userId?.profile?.address || "Address not available",
        phoneNumber: slot.userId?.phoneNumber || null,
        checkOutTime: todayDateEntry.checkOutTime || null,
        // Use directly from slot instead of mapping  dont use userId here
        subscriptionId: slot.subscriptionId || null,
        isReviewSubmitted: todayDateEntry.isReviewSubmitted,
        status: leaveMap[todayDateEntry._id.toString()] || "null",
        latitude: 17.28071211007542, 
        longitude: 78.54569911913873,
      };
  
    });
    return res.status(200).json({
      success: true,
      todaySlots,
      count: todaySlots.length,
    });
  } catch (error) {
    console.error("Error fetching today's slots:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch today's slots",
      error: error.message,
    });
  }
};



exports.getTomorrowSlots = async (req, res) => {
  try {
    const nurseId = req.nurseId;

    const startOfTomorrow = moment().add(1, 'day').startOf('day').toDate();
    const endOfTomorrow = moment().add(1, 'day').endOf('day').toDate();

    // Fetch tomorrow's slots for this nurse
    const nurseSlots = await SlotAssignment.find({
      dates: {
        $elemMatch: {
          date: { $gte: startOfTomorrow, $lte: endOfTomorrow },
          primaryNurse: nurseId
        }
      }
    })
      .populate('userId', 'profile phoneNumber')
      .lean();

    const userIds = nurseSlots.map(slot => slot.userId?._id).filter(Boolean);

    const subscriptions = await UserSubscription.find({
      userId: { $in: userIds },
      paymentStatus: "paid"
    }).select('_id userId').lean();

    const subscriptionMap = {};
    subscriptions.forEach(sub => {
      subscriptionMap[sub.userId.toString()] = sub._id;
    });

    const tomorrowSlots = nurseSlots.flatMap(slot => {
      const match = slot.dates.find(dateObj =>
        moment(dateObj.date).isBetween(startOfTomorrow, endOfTomorrow, null, '[]') &&
        String(dateObj.primaryNurse) === String(nurseId)
      );

      if (!match) return [];

      const userIdStr = slot.userId?._id?.toString();
      return {
        userName: slot.userId?.profile?.fullName || "N/A",
        packageName: slot.packageName || "N/A",
        timeSlot: match.timeSlot || "N/A",
        date: match.date || null,
        dateId: match._id || null,
        address: slot.userId?.profile?.address || "Address not available",
        phoneNumber: slot.userId?.phoneNumber || null,
        // subscriptionId: subscriptionMap[userIdStr] || null,
        subscriptionId: slot.subscriptionId || null,
      };
    });

    return res.status(200).json({
      success: true,
      tomorrowSlots,
      count: tomorrowSlots.length
    });

  } catch (error) {
    console.error("Error fetching tomorrow's slots:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong",
      error: error.message
    });
  }
};


exports.getUpcomingSlots = async (req, res) => {
  try {
    const nurseId = req.nurseId;
    const tomorrow = moment().add(1, "day").startOf("day").toDate();

    // Fetch nurse slots where nurse is assigned for upcoming dates
    const nurseSlots = await SlotAssignment.find({
      dates: {
        $elemMatch: {
          date: { $gte: tomorrow },
          primaryNurse: nurseId
        }
      }
    })
      .populate("userId", "profile phoneNumber")
      .lean();

    // Extract userIds from slots
    const userIds = nurseSlots.map(slot => slot.userId?._id).filter(Boolean);

    // Get subscriptions for those users
    const subscriptions = await UserSubscription.find({
      userId: { $in: userIds },
      paymentStatus: "paid"
    })
      .select("_id userId")
      .lean();

    // Build subscription map
    const subscriptionMap = {};
    subscriptions.forEach(sub => {
      subscriptionMap[sub.userId.toString()] = sub._id;
    });

    // Collect all dateIds from slots
    const dateIds = nurseSlots.flatMap(slot =>
      slot.dates
        .filter(
          dateObj =>
            moment(dateObj.date).isSameOrAfter(tomorrow, "day") &&
            String(dateObj.primaryNurse) === String(nurseId)
        )
        .map(dateObj => dateObj._id)
    );

    // Get leave requests for this nurse & those dates
    const leaveRequests = await leaveRequest
      .find({
        nurseId,
        dateId: { $in: dateIds }
      })
      .select("dateId status")
      .lean();

    // Build leave map
    const leaveMap = {};
    leaveRequests.forEach(leave => {
      leaveMap[leave.dateId.toString()] = leave.status;
    });

    // Build upcoming slots response
    const upcomingSlots = nurseSlots.flatMap(slot => {
      return slot.dates
        .filter(
          dateObj =>
            moment(dateObj.date).isSameOrAfter(tomorrow, "day") &&
            String(dateObj.primaryNurse) === String(nurseId)
        )
        .map(dateObj => ({
          userName: slot.userId?.profile?.fullName || "N/A",
          packageName: slot.packageName || "N/A",
          timeSlot: dateObj.timeSlot || "N/A",
          date: dateObj.date || null,
          dateId: dateObj._id || null,
          address: slot.userId?.profile?.address || "Address not available",
          phoneNumber: slot.userId?.phoneNumber || null,
          subscriptionId:
            subscriptionMap[slot.userId?._id?.toString()] || null,
          status: leaveMap[dateObj._id.toString()] || null
        }));
    });

    return res.status(200).json({
      success: true,
      upcomingSlots,
      count: upcomingSlots.length
    });
  } catch (error) {
    console.error("Error fetching upcoming slots:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch upcoming slots",
      error: error.message
    });
  }
};


exports.getPreviousSlots = async (req, res) => {
  try {
    const nurseId = req.nurseId;
    const todayStart = moment().startOf('day').toDate();

    const nurseSlots = await SlotAssignment.find({
      dates: {
        $elemMatch: {
          date: { $lt: todayStart },
          primaryNurse: nurseId
        }
      }
    })
      .populate('userId', 'profile phoneNumber')
      .lean();

    const previousSlots = nurseSlots.flatMap(slot =>
      slot.dates
        .filter(dateObj =>
          moment(dateObj.date).isBefore(todayStart, 'day') &&
          String(dateObj.primaryNurse) === String(nurseId)
        )
        .map(dateObj => ({
          userName: slot.userId?.profile?.fullName || "N/A",
          packageName: slot.packageName || "N/A",
          timeSlot: dateObj.timeSlot || "N/A",
          date: dateObj.date || null,
          dateId: dateObj._id || null,
          address: slot.userId?.profile?.address || "Address not available",
          phoneNumber: slot.userId?.phoneNumber || null
        }))
    );

    return res.status(200).json({
      success: true,
      previousSlots,
      count: previousSlots.length
    });

  } catch (error) {
    console.error("Error fetching previous slots:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch previous slots",
      error: error.message
    });
  }
};

exports.validateCheckInOtp = async (req, res) => {
  try {
    const nurseId = req.nurseId; // ensure this is set by middleware
    const { subscriptionId, dateId, otp, earlyReason, lateReason } = req.body;
    console.log("subscriptionId", subscriptionId)

    if (!subscriptionId || !dateId || !otp) {
      return res.status(400).json({ message: "Missing parameters." });
    }

    // Find slot where subscription matches AND nurse is assigned for that date
    const slot = await SlotAssignment.findOne({
      subscriptionId,
      dates: {
        $elemMatch: {
          _id: dateId,
          primaryNurse: nurseId
        }
      }
    });


    if (!slot) {
      return res.status(404).json({ message: "No matching slot found for this nurse." });
    }

    const dateEntry = slot.dates.id(dateId);
    if (!dateEntry) {
      return res.status(404).json({ message: "Date entry not found." });
    }

    if (dateEntry.isCheckInCompleted) {
      return res.status(409).json({ message: "Already checked in." });
    }

    if (dateEntry.checkInOtp !== otp) {
      return res.status(401).json({ message: "Invalid OTP." });
    }

    // Step 1: Parse slot start time
    const slotStartStr = dateEntry.timeSlot.split(" - ")[0];
    const slotStartTime = new Date(dateEntry.date);
    const [startHour, startMinute, meridian] = slotStartStr.match(/(\d+):(\d+)\s*(AM|PM)/i).slice(1);

    slotStartTime.setHours(
      meridian.toUpperCase() === "PM" && startHour !== "12" ? parseInt(startHour) + 12 : parseInt(startHour),
      parseInt(startMinute),
      0,
      0
    );

    const now = new Date();
    const diffInMinutes = (now - slotStartTime) / 60000;

    // Step 2: Early or late check-in
    if (diffInMinutes < -10) {
      if (!earlyReason) {
        return res.status(201).json({
          message: "Early check-in detected. Please provide a reason.",
          earlyCheckIn: true
        });
      }
      dateEntry.isEarlyCheckIn = true;
      dateEntry.earlyCheckInReason = earlyReason;
    } else if (diffInMinutes > 10) {
      if (!lateReason) {
        return res.status(202).json({
          message: "Late check-in detected. Please provide a reason.",
          lateCheckIn: true
        });
      }
      dateEntry.isLateCheckIn = true;
      dateEntry.lateCheckInReason = lateReason;
    }

    // Step 3: Record check-in
    const checkInDate = new Date();
    const checkInTimeString = checkInDate.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });
    dateEntry.checkInTime = checkInTimeString;
    dateEntry.isCheckInCompleted = true;
    dateEntry.isForceCheckin = true; // reset force check-in flag

    await slot.save();

    const title = "✅ Check-In Successful";
    const body = `🙌 You have successfully checked in on 📅 ${dateEntry.date.toDateString()} ⏰ ${dateEntry.timeSlot}.`;


    const primaryNurseData = await NurseModel.findById(nurseId);

    if (primaryNurseData?.fcmToken && primaryNurseData?.fcmTokenType) {
      const response = await sendPushNotification(
        primaryNurseData._id,
        primaryNurseData.fcmToken,
        primaryNurseData.fcmTokenType,
        title,
        body,
        { type: "checkInSuccess", role: "nurse", subscriptionId }
      );

      await notificationModel.create({
        title,
        body,
        recipients: [
          {
            userId: primaryNurseData._id, // nurseId saved as userId
            fcmToken: primaryNurseData.fcmToken,
            fcmTokenType: primaryNurseData.fcmTokenType,
            responseId: response.responseId || null,
            read: false,
          },
        ],
        status: response.success ? "sent" : "failed",
        type: "checkInSuccess",
      });
    }



    return res.status(200).json({
      message: "Check-in successful.",
      checkInTime: checkInTimeString,
      earlyCheckIn: !!dateEntry.isEarlyCheckIn,
      lateCheckIn: !!dateEntry.isLateCheckIn
    });

  } catch (error) {
    console.error("Check-in OTP validation failed:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};


exports.validateCheckoutOtp = async (req, res) => {
  try {
    const { subscriptionId, dateId, otp, earlyReason, lateReason } = req.body;
    console.log(req.body);
    if (!subscriptionId || !dateId || !otp) {
      return res.status(400).json({ message: "Missing parameters." });
    }

    const slot = await SlotAssignment.findOne({ subscriptionId });
    if (!slot) {
      return res.status(404).json({ message: "Slot not found." });
    }


    const dateEntry = slot.dates.id(dateId);
    if (!dateEntry) {
      return res.status(404).json({ message: "Date entry not found." });
    }

    if (dateEntry.isCheckoutCompleted) {
      return res.status(409).json({ message: "Already checked out." });
    }

    if (dateEntry.checkOutOtp !== otp) {
      return res.status(401).json({ message: "Invalid OTP." });
    }

    // Step 1: Parse slot end time from timeSlot string
    const slotEndStr = dateEntry.timeSlot.split(" - ")[1]; // e.g., "1:00PM"
    const slotEndTime = new Date(dateEntry.date); // Clone base date

    const [endHour, endMinute, meridian] = slotEndStr.match(/(\d+):(\d+)\s*(AM|PM)/i).slice(1);

    slotEndTime.setHours(
      meridian.toUpperCase() === "PM" && endHour !== "12" ? parseInt(endHour) + 12 : parseInt(endHour),
      parseInt(endMinute),
      0,
      0
    );

    const now = new Date();
    const diffInMinutes = (now - slotEndTime) / 60000; // Difference in minutes

    // Step 2: Detect early/late checkout
    if (diffInMinutes < -10) {
      // More than 10 min early
      if (!earlyReason) {
        return res.status(201).json({
          message: "Early checkout detected. Please provide a earlyReason.",
          earlyCheckOut: true
        });
      }
      dateEntry.isEarlyCheckOut = true;
      dateEntry.earlyCheckOutReason = earlyReason;
    } else if (diffInMinutes > 10) {
      // More than 10 min late
      if (!lateReason) {
        return res.status(202).json({
          message: "Late checkout detected. Please provide a lateReason.",
          lateCheckOut: true
        });
      }
      dateEntry.isLateCheckOut = true;
      dateEntry.lateCheckOutReason = lateReason;
    }
    const checkOutDate = new Date();
    const checkOutTimeString = checkOutDate.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
    dateEntry.checkOutTime = checkOutTimeString;
    dateEntry.isCheckoutCompleted = true;


    //  Calculate timeServed (minutes between check-in and checkout)
    if (dateEntry.checkInTime) {
      const [inHour, inMinute, inMeridian] = dateEntry.checkInTime.match(/(\d+):(\d+)\s*(AM|PM)/i).slice(1);
      const [outHour, outMinute, outMeridian] = checkOutTimeString.match(/(\d+):(\d+)\s*(AM|PM)/i).slice(1);

      const checkInDateObj = new Date(dateEntry.date);
      checkInDateObj.setHours(
        inMeridian.toUpperCase() === "PM" && inHour !== "12" ? parseInt(inHour) + 12 : parseInt(inHour),
        parseInt(inMinute),
        0,
        0
      );

      const checkOutDateObj = new Date(dateEntry.date);
      checkOutDateObj.setHours(
        outMeridian.toUpperCase() === "PM" && outHour !== "12" ? parseInt(outHour) + 12 : parseInt(outHour),
        parseInt(outMinute),
        0,
        0
      );

      const servedMinutes = Math.max(0, Math.floor((checkOutDateObj - checkInDateObj) / 60000));
      const hours = Math.floor(servedMinutes / 60);
      const minutes = servedMinutes % 60;
      const formattedTime = `${hours}h ${minutes}m`;
      dateEntry.timeServed = formattedTime; // store as minutes
    }

    await slot.save();
    const title = "✅ Checkout Successful";
    const body = `🎉 Your checkout on 📅 ${dateEntry.date.toDateString()} ⏰ ${dateEntry.timeSlot} was successful!`;

    const primaryNurseData = await NurseModel.findById(slot.dates.id(dateId).primaryNurse);

    if (primaryNurseData?.fcmToken && primaryNurseData?.fcmTokenType) {
      const response = await sendPushNotification(
        primaryNurseData._id,
        primaryNurseData.fcmToken,
        primaryNurseData.fcmTokenType,
        title,
        body,
        { type: "checkOutSuccess", role: "nurse", subscriptionId }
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
        type: "checkOutSuccess",
      });
    }

    return res.status(200).json({
      message: "Checkout successful.",
      checkOutTime: checkOutTimeString,
      timeServed: dateEntry.timeServed,
      earlyCheckOut: !!dateEntry.isEarlyCheckOut,
      lateCheckOut: !!dateEntry.isLateCheckOut
    });

  } catch (error) {
    console.error("Checkout OTP validation failed:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};



exports.generateCheckoutOtp = async (req, res) => {
  try {
    const { dateId, subscriptionId } = req.body; // ✅ include subscriptionId
    console.log(req.body);
    if (!dateId || !subscriptionId) {
      return res.status(400).json({ message: "Missing dateId or subscriptionId." });
    }

    // Find slot
    const slot = await SlotAssignment.findOne({ "dates._id": dateId, subscriptionId });
    if (!slot) {
      return res.status(404).json({ message: "Slot or date entry not found." });
    }

    // Find the specific date entry
    const dateEntry = slot.dates.id(dateId);
    if (!dateEntry) {
      return res.status(404).json({ message: "Date entry not found in slot." });
    }

    // Generate OTP
    const otp = generateOtp();
    dateEntry.checkOutOtp = otp;
    await slot.save();

    // Fetch user details from subscription
    const subscription = await UserSubscription.findById(subscriptionId).populate("userId");
    if (!subscription || !subscription.userId) {
      return res.status(404).json({ message: "User not found for this subscription." });
    }
    const user = subscription.userId;

    const title = "🔑 Checkout OTP";
    const body = ` OTP: ${otp}`;


    // Send push to user
    if (user?.fcmToken && user?.fcmTokenType) {
      const response = await sendPushNotification(
        user._id,
        user.fcmToken,
        user.fcmTokenType,
        title,
        body,
        { type: "checkoutOtp", role: "user", subscriptionId }
      );

      // Save notification in DB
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
        type: "checkoutOtp",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Checkout OTP generated & sent to user.",
      otp,
    });
  } catch (error) {
    console.error("Error generating checkout OTP:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

exports.resendCheckoutOtp = async (req, res) => {
  try {
    const { dateId, subscriptionId } = req.body;
    console.log(req.body);

    if (!dateId || !subscriptionId) {
      return res.status(400).json({ message: "Missing dateId or subscriptionId." });
    }
    const slot = await SlotAssignment.findOne({ "dates._id": dateId, subscriptionId });
    if (!slot) {
      return res.status(404).json({ message: "Slot or date entry not found." });
    }
    const dateEntry = slot.dates.id(dateId);
    if (!dateEntry) {
      return res.status(404).json({ message: "Date entry not found in slot." });
    }
    const otp = generateOtp();
    dateEntry.checkOutOtp = otp;
    await slot.save();

    const subscription = await UserSubscription.findById(subscriptionId).populate("userId");
    if (!subscription || !subscription.userId) {
      return res.status(404).json({ message: "User not found for this subscription." });
    }
    const user = subscription.userId;

    const title = "🔁 Resend Checkout OTP";
    const body = `Your new Checkout OTP is: ${otp}`;

    // Send push notification
    if (user?.fcmToken && user?.fcmTokenType) {
      const response = await sendPushNotification(
        user._id,
        user.fcmToken,
        user.fcmTokenType,
        title,
        body,
        { type: "checkoutOtpResend", role: "user", subscriptionId }
      );

      // Save notification in DB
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
        type: "checkoutOtpResend",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Checkout OTP resent to user.",
      otp, 
    });

  } catch (error) {
    console.error("Error resending checkout OTP:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};





