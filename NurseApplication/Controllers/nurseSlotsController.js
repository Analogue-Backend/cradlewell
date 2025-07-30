const SlotAssignment = require('../../Models/SlotAssignmentModel');
const moment = require('moment');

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

// GET /api/nurse/today-slots
exports.getTodaysSlots = async (req, res) => {
  try {
    const nurseId = req.nurseId;
      console.log(nurseId);

    const today = moment().format("YYYY-MM-DD");

    const slots = await SlotAssignment.find({
      $or: [
        { primaryNurse: nurseId },
        { backupNurse: nurseId }
      ],
      $expr: {
        $and: [
          { $lte: [ { $dateToString: { format: "%Y-%m-%d", date: "$dateRange.start" } }, today ] },
          { $gte: [ { $dateToString: { format: "%Y-%m-%d", date: "$dateRange.end" } }, today ] }
        ]
      }
    });

    return res.status(200).json({ success: true, slots });
  } catch (error) {
    console.error('Error fetching today\'s slots:', error);
    return res.status(500).json({ success: false, message: "Something went wrong", error });
  }
};


// GET /api/nurse/tomorrow-slots
exports.getTomorrowSlots = async (req, res) => {
  try {
    const nurseId = req.nurseId;

    const startOfTomorrow = moment().add(1, 'day').startOf('day').toDate();
    const endOfTomorrow = moment().add(1, 'day').endOf('day').toDate();

    const slots = await SlotAssignment.find({
      $or: [
        { primaryNurse: nurseId },
        { backupNurse: nurseId }
      ],
      "dateRange.start": { $lte: endOfTomorrow },
      "dateRange.end": { $gte: startOfTomorrow }
    });

    res.status(200).json({ success: true, slots });
  } catch (error) {
    console.error('Error fetching tomorrow\'s slots:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};


exports.validateCheckInOtp = async (req, res) => {
  try {
    const { subscriptionId, date, otp } = req.body;

    if (!subscriptionId || !date || !otp) {
      return res.status(400).json({ message: "Missing parameters." });
    }

    const slot = await SlotAssignment.findOne({
      subscriptionId,
      "dates.date": new Date(date), // ensure same format/timezone
    });

    if (!slot) {
      return res.status(404).json({ message: "Slot not found for this date." });
    }

    const dateEntry = slot.dates.find(d =>
      new Date(d.date).toDateString() === new Date(date).toDateString()
    );

    if (!dateEntry) {
      return res.status(404).json({ message: "Date not part of slot assignment." });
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

    await SlotAssignment.save();

    return res.status(200).json({ message: "Check-in successful." });

  } catch (error) {
    console.error("OTP validation failed:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

