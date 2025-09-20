const SlotAssignment = require('../../Models/SlotAssignmentModel');
const moment = require('moment');
const mongoose = require("mongoose");

exports.getAttendance = async (req, res) => {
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
      .populate('userId', 'profile phoneNumber fullName')
      .lean();

   const previousSlots = nurseSlots.flatMap(slot =>
  slot.dates
    .filter(dateObj =>
      moment(dateObj.date).isBefore(todayStart, 'day') &&
      String(dateObj.primaryNurse) === String(nurseId)
    )
   .map(dateObj => {
 
  let timeServed = (dateObj.timeServed && dateObj.timeServed !== "0")
    ? dateObj.timeServed
    : "-";

  
  if ((!dateObj.timeServed || dateObj.timeServed === "0") 
      && dateObj.checkInTime && dateObj.checkOutTime) {
    const checkIn = moment(dateObj.checkInTime, "hh:mm A");
    const checkOut = moment(dateObj.checkOutTime, "hh:mm A");

    if (checkOut.isAfter(checkIn)) {
      const duration = moment.duration(checkOut.diff(checkIn));
      timeServed = `${duration.hours()}h ${duration.minutes()}min`;
    }
  }

  return {
    userName: slot.userId?.profile?.fullName || "N/A",
    packageName: slot.packageName || "N/A",
    timeSlot: dateObj.timeSlot || "N/A",
    date: dateObj.date || null,
    dateId: dateObj._id || null,
    checkInTime: dateObj.checkInTime || "-",
    checkOutTime: dateObj.checkOutTime || "-",
    isCheckInCompleted: dateObj.isCheckInCompleted,
    isCheckoutCompleted: dateObj.isCheckoutCompleted,
    isEarlyCheckIn: dateObj.isEarlyCheckIn,
    isLateCheckIn: dateObj.isLateCheckIn,
    isEarlyCheckOut: dateObj.isEarlyCheckOut,
    isLateCheckOut: dateObj.isLateCheckOut,
    isPaused: dateObj.isPaused,
    isNurseOnLeave: dateObj.isNurseLeave,
    timeServed,   
  };
   
})
   )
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

exports.getNurseTomorrowReminders = async (req, res) => {
  try {
    const nurseId = req.nurseId;

    const startOfTomorrow = moment().add(1, 'day').startOf('day').toDate();
    const endOfTomorrow = moment().add(1, 'day').endOf('day').toDate();

    // Fetch tomorrow's slots for this nurse
    const nurseSlots = await SlotAssignment.find({
      dates: {
        $elemMatch: {
          date: { $gte: startOfTomorrow, $lte: endOfTomorrow },
          primaryNurse: nurseId,
        },
      },
    })
      .populate('userId', 'profile phoneNumber')
      .lean();

    if (!nurseSlots.length) {
      return res.status(200).json({ success: true, reminders: [], count: 0 });
    }

    // ✅ Step 1: Collect only tomorrow's dates for this nurse
    const remindersMap = {};

    nurseSlots.forEach((slot) => {
      slot.dates
        .filter(
          (dateObj) =>
            String(dateObj.primaryNurse) === String(nurseId) &&
            dateObj.date >= startOfTomorrow &&
            dateObj.date <= endOfTomorrow
        )
        .forEach((dateObj) => {
          const userName = slot.userId?.profile?.fullName || 'User';
          const key = userName; // group by user

          if (!remindersMap[key]) {
            remindersMap[key] = {
              user: userName,
              times: [],
            };
          }

          remindersMap[key].times.push(dateObj.timeSlot || 'N/A');
        });
    });

    // ✅ Step 2: Convert map to reminders array
    const reminders = Object.values(remindersMap).map((r) => ({
      message: `${r.user} Appointment(s) tomorrow at ${r.times.join(', ')}`,
    }));

    return res.status(200).json({
      success: true,
      reminders,
      count: reminders.length,
    });
  } catch (error) {
    console.error("Error fetching tomorrow's reminders:", error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong',
      error: error.message,
    });
  }
};


const Booking = require("../../Models/Booking"); 

exports.getNurseLeavesHistory = async (req, res) => {
  try {
    const nurseId = req.nurseId;

    if (!nurseId) {
      return res.status(400).json({
        success: false,
        message: "Nurse ID is required",
      });
    }

    const nurseBookings = await Booking.findOne({ nurseId })
      .populate("userId", "profile.fullName") 
      .lean();

    if (!nurseBookings || !nurseBookings.bookings.length) {
      return res.status(200).json({
        success: true,
        leaves: [],
        count: 0,
      });
    }

    const leaves = nurseBookings.bookings
      .filter(
        (b) =>
          b.status === "sick-leave" ||
          b.status === "casual-leave" ||
          b.status === "paused"
      )
      .map((b) => {
        let leaveType = "Leave";
        if (b.status === "sick-leave") leaveType = "Sick Leave";
        else if (b.status === "casual-leave") leaveType = "Casual Leave";
        else if (b.status === "paused") leaveType = "Paused";

        return {
          date: moment(b.date).format("YYYY-MM-DD"),
          timeSlot: b.timeSlot,
          leaveType,
          checkIn: "--",
          checkOut: "--",
          totalHours: "--",
          userName: nurseBookings.userId?.profile?.fullName || "Unknown",
        };
      });

    return res.status(200).json({
      success: true,
      leaves,
      count: leaves.length,
    });
  } catch (error) {
    console.error("Error fetching nurse leaves:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch nurse leaves history",
      error: error.message,
    });
  }
};


