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

    const startOfToday = moment().startOf('day').toDate();
    const endOfToday = moment().endOf('day').toDate();

    const slots = await SlotAssignment.find({
      $or: [
        { primaryNurse: nurseId },
        { backupNurse: nurseId }
      ],
      "dateRange.start": { $lte: endOfToday },
      "dateRange.end": { $gte: startOfToday }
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
