const SlotAssignment = require('../../Models/SlotAssignmentModel');
const moment = require('moment');
const UserSubscription = require("../../Models/UserSubscriptionModel")
const { generateOtp } = require("../../middlewares/handlers");


exports.getSummaryCard = async (req, res) => {
  const nurseId = req.nurseId;
  const today = moment().startOf('day');
  const tomorrow = moment(today).add(1, 'day');

  try {
    // Fetch all slots for this nurse
    const slots = await SlotAssignment.find({
       $or: [
        { "dates.primaryNurse": nurseId }
      ]
    });

    let todayAppointments = 0;
    let todayAttendanceMinutes = 0;
    let weeklyAttendanceMinutes = 0;

    const weekStart = moment().startOf('isoWeek');
    const weekEnd = moment().endOf('isoWeek');

    slots.forEach(slot => {
      slot.dates.forEach(dateEntry => {
        const date = moment(dateEntry.date);

        // Only count slots that have both checkin and checkout done
        const isCompleted = dateEntry.isCheckInCompleted && dateEntry.isCheckoutCompleted;

        // Parse duration from timeSlot (e.g., "7:00 AM - 11:00 AM")
        const [startStr, endStr] = dateEntry.timeSlot?.split(" - ") || [];
        const start = moment(startStr, "h:mm A");
        const end = moment(endStr, "h:mm A");
        const duration = end.diff(start, "minutes");

        if (date.isSame(today, "day")) {
          todayAppointments++;
          if (isCompleted) todayAttendanceMinutes += duration;
        }

        if (isCompleted && date.isBetween(weekStart, weekEnd, null, '[]')) {
          weeklyAttendanceMinutes += duration;
        }
      });
    });

    return res.status(200).json({
      todaySlotCount: todayAppointments,
      attendanceHoursToday: `${(todayAttendanceMinutes / 60).toFixed(1)} hrs`,
      attendanceHoursThisWeek: `${(weeklyAttendanceMinutes / 60).toFixed(1)} hrs`
    });

  } catch (err) {
    console.error("Error in getSummaryCard:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

exports.getTodaysSlots = async (req, res) => {
  try {
    const nurseId = req.nurseId;
    const today = moment().startOf('day');

    // Get slots where the nurse is primary
    const nurseSlots = await SlotAssignment.find({
      $or: [
        { "dates.primaryNurse": nurseId }
      ]
    })
      .populate('userId', 'profile phoneNumber')  // Get profile and phone number
      .lean();

    const userIds = nurseSlots.map(slot => slot.userId?._id).filter(Boolean);

    // Fetch subscriptions for these users
    const subscriptions = await UserSubscription.find({
      userId: { $in: userIds },
      paymentStatus: "paid"
    }).select('_id userId').lean();

    const subscriptionMap = {};
    subscriptions.forEach(sub => {
      subscriptionMap[sub.userId.toString()] = sub._id;
    });

    const todaySlots = nurseSlots.map(slot => {
      const todaysDates = slot.dates?.filter(dateObj => {
        const slotDate = moment(dateObj.date).startOf('day');
        return slotDate.isSame(today);
      });

      const dateEntry = todaysDates[0];
      if (!todaysDates || todaysDates.length === 0) return null;

      const userIdStr = slot.userId?._id?.toString();
      return {
        userName: slot.userId?.profile?.fullName || "N/A",
        packageName: slot.packageName,
        timeSlot: todaysDates[0].timeSlot,
        date: todaysDates[0].date,
        dateId: dateEntry._id,
        address: slot.userId?.profile?.address || "Address not available",
        phoneNumber: slot.userId?.phoneNumber || null,
        subscriptionId: subscriptionMap[userIdStr] || null
      };
    }).filter(slot => slot !== null);

    return res.status(200).json({
      success: true,
      todaySlots,
      count: todaySlots.length
    });
  } catch (error) {
    console.error("Error fetching today's slots:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch today's slots",
      error: error.message
    });
  }
};

exports.getTomorrowSlots = async (req, res) => {
  try {
    const nurseId = req.nurseId;

    const startOfTomorrow = moment().add(1, 'day').startOf('day');
    const endOfTomorrow = moment().add(1, 'day').endOf('day');

    // Fetch all slot assignments for the nurse
    const nurseSlots = await SlotAssignment.find({
      $or: [
        { "dates.primaryNurse": nurseId }
      ]
    })
      .populate('userId', 'profile phoneNumber')
      .lean();
    const userIds = nurseSlots.map(slot => slot.userId?._id).filter(Boolean);

    const subscriptions = await UserSubscription.find({
      userId: { $in: userIds },
      paymentStatus: "paid"
    }).select('_id userId').lean();

    // Create a map for userId -> subscriptionId
    const subscriptionMap = {};
    for (const sub of subscriptions) {
      if (sub.userId) {
        subscriptionMap[sub.userId.toString()] = sub._id;
      }
    }

    // Process tomorrow's slots
    const tomorrowSlots = nurseSlots.map(slot => {
      const matchingDates = slot.dates?.filter(dateObj => {
        const slotDate = moment(dateObj.date);
        return slotDate.isBetween(startOfTomorrow, endOfTomorrow, null, '[]');
      });

      if (!matchingDates || matchingDates.length === 0) return null;

      const dateEntry = matchingDates[0];
      const user = slot.userId || {};
      const userIdStr = user._id?.toString();
      const profile = user.profile || {};

      return {
        userName: profile.fullName || "N/A",
        packageName: slot.packageName,
        timeSlot: dateEntry.timeSlot,
        date: dateEntry.date,
        dateId: dateEntry._id,
        subscriptionId: subscriptionMap[userIdStr] || null,
        address: profile.address || "Address not available",
        phoneNumber: user.phoneNumber || null,
      };
    }).filter(Boolean); // removes nulls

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
    const tomorrow = moment().add(1, 'day').startOf('day');

    // Get all slots where nurse is either primary or backup
    const nurseSlots = await SlotAssignment.find({
      $or: [
         { "dates.primaryNurse": nurseId }  
      ]
    })
      .populate('userId', 'profile phoneNumber')
      .lean();

    const userIds = nurseSlots.map(slot => slot.userId?._id).filter(Boolean);

    // Fetch subscriptions for these users
    const subscriptions = await UserSubscription.find({
      userId: { $in: userIds },
      paymentStatus: "paid"
    }).select('_id userId').lean();

    const subscriptionMap = {};
    subscriptions.forEach(sub => {
      subscriptionMap[sub.userId.toString()] = sub._id;
    });

    const upcomingSlots = nurseSlots.flatMap(slot => {
      const userIdStr = slot.userId?._id?.toString();
      return (slot.dates || [])
        .filter(dateObj => moment(dateObj.date).isSameOrAfter(tomorrow, 'day'))
        .map(dateObj => ({
          userName: slot.userId?.profile?.fullName || "N/A",
          packageName: slot.packageName,
          timeSlot: dateObj.timeSlot,
          date: dateObj.date,
          dateId: dateObj._id,
          address: slot.userId?.profile?.address || "Address not available",
          phoneNumber: slot.userId?.phoneNumber || null,
          subscriptionId: subscriptionMap[userIdStr] || null,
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
    const today = moment().startOf('day');

    const nurseSlots = await SlotAssignment.find({
      $or: [
         { "dates.primaryNurse": nurseId }
      ]
    })
      .populate('userId', 'profile phoneNumber')
      .lean();

    const previousSlots = nurseSlots.flatMap(slot => {
      return (slot.dates || [])
        .filter(dateObj => moment(dateObj.date).isBefore(today, 'day'))
        .map(dateObj => ({
          userName: slot.userId?.profile?.fullName || "N/A",
          packageName: slot.packageName,
          timeSlot: dateObj.timeSlot,
          date: dateObj.date,
          address: slot.userId?.profile?.address || "Address not available",
          phoneNumber: slot.userId?.phoneNumber || null,
        }));
    });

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
    const { subscriptionId, dateId, otp, earlyReason, lateReason } = req.body;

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

    if (dateEntry.isCheckInCompleted) {
      return res.status(409).json({ message: "Already checked in." });
    }
      if (dateEntry.checkInOtp !== otp) {
      return res.status(401).json({ message: "Invalid OTP." });
    }

    // Step 1: Parse slot start time
    const slotStartStr = dateEntry.timeSlot.split(" - ")[0]; // e.g., "12:05AM"
    const slotStartTime = new Date(dateEntry.date);

    const [startHour, startMinute, meridian] = slotStartStr.match(/(\d+):(\d+)\s*(AM|PM)/i).slice(1);

    slotStartTime.setHours(
      meridian.toUpperCase() === "PM" && startHour !== "12" ? parseInt(startHour) + 12 : parseInt(startHour),
      parseInt(startMinute),
      0,
      0
    );

    const now = new Date();
    const diffInMinutes = (now - slotStartTime) / 60000; // current - slot start in minutes

    // Step 2: Early or late check-in detection
    if (diffInMinutes < -10) {
      // More than 10 min early
      if (!earlyReason) {
        return res.status(403).json({
          message: "Early check-in detected. Please provide a reason.",
          earlyCheckIn: true,
        });
      }
      dateEntry.isEarlyCheckIn = true;
      dateEntry.earlyCheckInReason = earlyReason;

    } else if (diffInMinutes > 10) {
      // More than 10 min late
      if (!lateReason) {
        return res.status(403).json({
          message: "Late check-in detected. Please provide a reason.",
          lateCheckIn: true,
        });
      }
      dateEntry.isLateCheckIn = true;
      dateEntry.lateCheckInReason = lateReason;
    }

    // Step 3: Validate OTP
    // if (dateEntry.checkInOtp !== otp) {
    //   return res.status(401).json({ message: "Invalid OTP." });
    // }

    const checkInDate = new Date();
    const checkInTimeString = checkInDate.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
    dateEntry.checkInTime = checkInTimeString;
    dateEntry.isCheckInCompleted = true;

    await slot.save();

    // Step 5: Response
    return res.status(200).json({
      message: "Check-in successful.",
      checkInTime: checkInTimeString,
      earlyCheckIn: !!dateEntry.isEarlyCheckIn,
      lateCheckIn: !!dateEntry.isLateCheckIn,
    });

  } catch (error) {
    console.error("Check-in OTP validation failed:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

exports.validateCheckoutOtp = async (req, res) => {
  try {
    const { subscriptionId, dateId, otp, earlyReason, lateReason } = req.body;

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
        return res.status(403).json({
          message: "Early checkout detected. Please provide a earlyReason.",
          earlyCheckOut: true
        });
      }
      dateEntry.isEarlyCheckOut = true;
      dateEntry.earlyCheckOutReason = earlyReason;
    } else if (diffInMinutes > 10) {
      // More than 10 min late
      if (!lateReason) {
        return res.status(403).json({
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
      dateEntry.timeServed = servedMinutes; // store as minutes
    }

    await slot.save();

    // Step 4: Response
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
    const { dateId } = req.body;
    if (!dateId) {
      return res.status(400).json({ message: "Missing dateId." });
    }
    // Find the slot assignment that contains the date subdocument with this ID
    const slot = await SlotAssignment.findOne({ "dates._id": dateId });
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
    console.log("Generated OTP:", otp);
    dateEntry.checkOutOtp = otp;

    // Save the updated document
    await slot.save();

    return res.status(200).json({
      success: true,
      message: "Checkout OTP generated.",
      otp,
    });
  } catch (error) {
    console.error("Error generating checkout OTP:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};





