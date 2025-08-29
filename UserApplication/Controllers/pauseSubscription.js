const UserSubscription = require("../../Models/UserSubscriptionModel");
const SlotAssignment = require("../../Models/SlotAssignmentModel");
const Booking = require("../../Models/Booking")
const NurseModel = require("../../Models/NurseModel");
const { generateOtp } = require("../../middlewares/handlers");
const UserModel = require("../../Models/UserModel");
const BabyModel = require("../../Models/BabyModel");
const CarePackageModel = require("../../Models/CarePackageModel");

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


exports.pauseSubscription = async (req, res) => {
  try {
    const { subscriptionId } = req.params;
    const { pauseDates, reason } = req.body;

    // Validate inputs
    if (!pauseDates || !Array.isArray(pauseDates) || pauseDates.length === 0) {
      return res.status(400).json({ message: "Pause dates are required" });
    }

    if (!reason || typeof reason !== "string" || reason.trim() === "") {
      return res.status(400).json({ message: "Pause reason is required" });
    }

    // Find subscription
    const subscription = await UserSubscription.findById(subscriptionId);
    if (!subscription) {
      return res.status(404).json({ message: "Subscription not found" });
    }

    const startDate = new Date(subscription.startDate);
    const currentEndDate = new Date(subscription.endDate);

    // ✅ Already paused count
    const alreadyPausedCount = subscription.pauseDates.length;
    if (alreadyPausedCount >= 3) {
      return res.status(400).json({ message: "Pause limit reached (3 days max)" });
    }

    // ✅ Parse and validate new pause dates (strings)
    let parsedPauseDates = pauseDates.map(d => ({
      date: new Date(d),
      reason
    })).filter(entry => entry.date >= startDate && entry.date <= currentEndDate);

    // ✅ Remove duplicates
    const existingPauseTimestamps = subscription.pauseDates.map(
      d => new Date(d.date).getTime()
    );
    parsedPauseDates = parsedPauseDates.filter(
      entry => !existingPauseTimestamps.includes(entry.date.getTime())
    );

    if (parsedPauseDates.length === 0) {
      return res.status(400).json({ message: "No new valid pause dates to add" });
    }

    // ✅ Prevent exceeding 3
    const totalAfterThisPause = alreadyPausedCount + parsedPauseDates.length;
    if (totalAfterThisPause > 3) {
      const allowed = 3 - alreadyPausedCount;
      parsedPauseDates = parsedPauseDates.slice(0, allowed);
    }

    // Update subscription
    subscription.pauseDates.push(...parsedPauseDates);
    subscription.isPaused = true;

    // Extend subscription end date
    const extraDays = parsedPauseDates.length;
    const newEndDate = new Date(currentEndDate);
    newEndDate.setDate(newEndDate.getDate() + extraDays);
    subscription.endDate = newEndDate;

    // ✅ Disable pause button if reached limit
    subscription.pauseButton = subscription.pauseDates.length < 3;

    await subscription.save();

    // Slot assignment update
    const slotAssignment = await SlotAssignment.findOne({ subscriptionId: subscription._id });
    if (!slotAssignment) {
      return res.status(404).json({ message: "Slot assignment not found" });
    }

    const nurseId = slotAssignment.dates.find(d => d.primaryNurse)?.primaryNurse;
    if (!nurseId) {
      return res.status(404).json({ message: "No nurse assigned to this subscription" });
    }

    const primaryNurseData = await NurseModel.findById(nurseId);

    // ✅ Prevent duplicate slot creation
    const existingDates = new Set(
      slotAssignment.dates.map(d => new Date(d.date).getTime())
    );

    const dateList = getDateArray(currentEndDate, subscription.endDate)
      .filter(date => !existingDates.has(date.getTime())) // only new ones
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

    // Reset nurse assignment for paused dates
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

    // Update nurse booking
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

    // ✅ Final response
    return res.status(200).json({
      message: "Subscription paused successfully",
      pauseDates: subscription.pauseDates,
      newEndDate: subscription.endDate,
      pauseButton: subscription.pauseButton
    });

  } catch (error) {
    console.error("Pause Subscription Error:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};






