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
      primaryNurse: nurseId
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
      $or: [{ primaryNurse: nurseId }]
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

      if (!todaysDates || todaysDates.length === 0) return null;

      const userIdStr = slot.userId?._id?.toString();
      return {
        userName: slot.userId?.profile?.fullName || "N/A",
        packageName: slot.packageName,
        timeSlot: todaysDates[0].timeSlot,
        date: todaysDates[0].date,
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

    const nurseSlots = await SlotAssignment.find({
      $or: [
        { primaryNurse: nurseId },
        { backupNurse: nurseId }
      ]
    })
      .populate('userId', 'profile phoneNumber')
      .lean();

    const tomorrowSlots = nurseSlots.map(slot => {
      const matchingDates = slot.dates.filter(dateObj => {
        const slotDate = moment(dateObj.date);
        return slotDate.isBetween(startOfTomorrow, endOfTomorrow, null, '[]');
      });

      if (matchingDates.length === 0) return null;

      return {
        userName: slot.userId?.profile?.fullName || "N/A",
        packageName: slot.packageName,
        timeSlot: matchingDates[0].timeSlot,
        date: matchingDates[0].date,
        address: slot.userId?.profile?.address || "Address not available",
        phoneNumber: slot.userId?.phoneNumber || null,
      };
    }).filter(slot => slot !== null);

    return res.status(200).json({
      success: true,
      tomorrowSlots,
      count: tomorrowSlots.length
    });

  } catch (error) {
    console.error("Error fetching tomorrow's slots:", error);
    res.status(500).json({ success: false, message: "Something went wrong", error: error.message });
  }
};

exports.validateCheckInOtp = async (req, res) => {
  try {
    const { subscriptionId, dateId, otp, earlyReason } = req.body;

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

    // Step 1: Determine if it's an early check-in
    const slotStartStr = dateEntry.timeSlot.split(" - ")[0]; // "7:00 AM"
    const slotStartTime = new Date(dateEntry.date);
    const [startHour, startMinute, meridian] = slotStartStr.match(/(\d+):(\d+)\s*(AM|PM)/i).slice(1);
    slotStartTime.setHours(
      meridian.toUpperCase() === "PM" && startHour !== "12" ? parseInt(startHour) + 12 : parseInt(startHour),
      parseInt(startMinute),
      0,
      0
    );

    const now = new Date();
    const minutesDiff = (slotStartTime.getTime() - now.getTime()) / (60 * 1000); // in minutes

    if (minutesDiff > 10) {
      // Early check-in detected
      if (!earlyReason) {
        return res.status(403).json({
          message: "Early check-in detected. Please provide a reason before proceeding with OTP.",
          earlyCheckIn: true
        });
      } else {
        dateEntry.earlyCheckInReason = earlyReason;
        dateEntry.isEarlyCheckIn = true;
      }
    }

    // Validate OTP
    if (dateEntry.checkInOtp !== otp) {
      return res.status(401).json({ message: "Invalid OTP." });
    }

    // Mark check-in as complete
    dateEntry.isCheckInCompleted = true;
    dateEntry.checkInTime = new Date().toLocaleTimeString("en-IN", {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    await slot.save();

    return res.status(200).json({ message: "Check-in successful." });

  } catch (error) {
    console.error("Check-in OTP validation failed:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};



exports.validateCheckoutOtp = async (req, res) => {
  try {
    const { subscriptionId, dateId, otp } = req.body;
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

    // Mark checkout as complete
    dateEntry.isCheckoutCompleted = true;
    dateEntry.checkOutTime = new Date().toLocaleTimeString("en-IN", {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    await slot.save();

    return res.status(200).json({ message: "Checkout successful." });

  } catch (error) {
    console.error("Checkout OTP validation failed:", error);
    res.status(500).json({ message: "Internal server error." });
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





