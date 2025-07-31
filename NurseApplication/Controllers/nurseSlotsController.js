const SlotAssignment = require('../../Models/SlotAssignmentModel');
const moment = require('moment');
const UserSubscription = require("../../Models/UserSubscriptionModel")
const { generateOtp } = require("../../middlewares/handlers");
// GET /api/nurse/:nurseId/summary
exports.getSummaryCard = async (req, res) => {
  const nurseId = req.nurseId;


  const today = moment().startOf('day');
  const weekStart = moment().startOf('isoWeek');
  const weekEnd = moment().endOf('isoWeek');

  try {
    // Weekly completed slots
    const completedWeeklySlots = await SlotAssignment.find({
      primaryNurse: nurseId,
      isCompleted: true,
      'dateRange.start': { $lte: weekEnd.toDate() },
      'dateRange.end': { $gte: weekStart.toDate() }
    });

    const totalMinutes = completedWeeklySlots.reduce((sum, slot) => {
      const [start, end] = slot.timeSlot.split(' - ');
      return sum + moment(end, 'h:mm A').diff(moment(start, 'h:mm A'), 'minutes');
    }, 0);

    const totalHours = (totalMinutes / 60).toFixed(1); // Hours with 1 decimal

    // Today's Slot Count
    const todaySlotCount = await SlotAssignment.countDocuments({
      primaryNurse: nurseId,
      'dateRange.start': { $lte: today.toDate() },
      'dateRange.end': { $gte: today.toDate() }
    });

    res.status(200).json({
      attendanceHoursThisWeek: `${totalHours} hrs`,
      todaySlotCount
    });
  } catch (err) {
    console.error('Error in getSummaryCard:', err);
    res.status(500).json({ error: 'Internal server error' });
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

    if (dateEntry.isCheckInCompleted) {
      return res.status(409).json({ message: "Already checked in." });
    }

    if (dateEntry.checkInOtp !== otp) {
      return res.status(401).json({ message: "Invalid OTP." });
    }

    // Mark check-in as complete
    dateEntry.isCheckInCompleted = true;
    dateEntry.checkInTime = new Date();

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
    dateEntry.checkOutTime = new Date();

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





