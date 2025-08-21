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
      .populate('userId', 'profile phoneNumber')
      .lean();

   const previousSlots = nurseSlots.flatMap(slot =>
  slot.dates
    .filter(dateObj =>
      moment(dateObj.date).isBefore(todayStart, 'day') &&
      String(dateObj.primaryNurse) === String(nurseId)
    )
    .map(dateObj => {
      // Default time served
      let timeServed = "-";

      // Calculate only if both check-in and check-out exist
      if (dateObj.checkInTime && dateObj.checkOutTime) {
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
        isCheckInCompleted: dateObj.isCheckInCompleted ,
        isCheckoutCompleted: dateObj.isCheckoutCompleted,
        isEarlyCheckIn: dateObj.isEarlyCheckIn,
        isLateCheckIn: dateObj.isLateCheckIn,
        isEarlyCheckOut: dateObj.isEarlyCheckOut,
        isLateCheckOut: dateObj.isLateCheckOut,
        isPaused:dateObj.isPaused,
        isNurseOnLeave:dateObj.isNurseLeave,
        timeServed : dateObj.timeServed
      };
    })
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
          primaryNurse: nurseId
        }
      }
    })
      .populate('userId', 'profile phoneNumber')
      .lean();

    if (!nurseSlots.length) {
      return res.status(200).json({ success: true, reminders: [], count: 0 });
    }

    const reminders = nurseSlots.flatMap(slot => {
      return slot.dates
        .filter(dateObj =>
          moment(dateObj.date).isBetween(startOfTomorrow, endOfTomorrow, null, '[]') &&
          String(dateObj.primaryNurse) === String(nurseId)
        )
        .map(dateObj => ({
          message: `${slot.userId?.profile?.fullName || "User"} Appointment tomorrow at ${dateObj.timeSlot || "N/A"}`
        }));
    });

    return res.status(200).json({
      success: true,
      reminders,
      count: reminders.length
    });

  } catch (error) {
    console.error("Error fetching tomorrow's reminders:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong",
      error: error.message
    });
  }
};
