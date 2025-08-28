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
    const { pauseDates ,reason } = req.body;

    if (!pauseDates || !Array.isArray(pauseDates) || pauseDates.length === 0) {
      return res.status(400).json({ message: "Pause dates with reasons are required" });
    }
    
    if (!reason || typeof reason !== "string" || reason.trim() === "") {
      return res.status(400).json({ message: "Pause reason is required" });
    }

    if (pauseDates.length > 3) {
      return res.status(400).json({ message: "You can only pause up to 3 dates" });
    }

    // Validate input: each entry must have a date and reason
    const parsedPauseDates = pauseDates
      .filter(entry => entry.date && entry.reason)
      .map(entry => ({
        date: new Date(entry.date),
        reason: entry.reason
      }));

    if (parsedPauseDates.length === 0) {
      return res.status(400).json({ message: "All provided pause dates are invalid" });
    }

    const subscription = await UserSubscription.findById(subscriptionId);
    if (!subscription) {
      return res.status(404).json({ message: "Subscription not found" });
    }

    const startDate = new Date(subscription.startDate);
    const currentEndDate = new Date(subscription.endDate);

    let validPauseEntries = parsedPauseDates
      .filter(date => date >= startDate && date <= currentEndDate)
      .map(date => ({
        date,
        reason
      }));

    // Remove dates that are already paused
    const existingPauseTimestamps = subscription.pauseDates.map(d => new Date(d.date).getTime());
    validPauseEntries = validPauseEntries.filter(
      entry => !existingPauseTimestamps.includes(entry.date.getTime())
    );

    if (validPauseEntries.length === 0) {
      return res.status(400).json({ message: "No new valid pause dates to add" });
    }

    // Update subscription with new pause entries
    subscription.pauseDates.push(...validPauseEntries);
    subscription.isPaused = true;

    // Extend end date
    const extraDays = validPauseEntries.length;
    const newEndDate = new Date(currentEndDate);
    newEndDate.setDate(currentEndDate.getDate() + extraDays);
    subscription.endDate = newEndDate;
    await subscription.save();

    // Get slot assignment
    const slotAssignment = await SlotAssignment.findOne({ subscriptionId: subscription._id });
    if (!slotAssignment) {
      return res.status(404).json({ message: "Slot assignment not found" });
    }

    const nurseId = slotAssignment.dates.find(d => d.primaryNurse)?.primaryNurse;
    if (!nurseId) {
      return res.status(404).json({ message: "No nurse assigned to this subscription" });
    }

    const primaryNurseData = await NurseModel.findById(nurseId);

    // Add new slot entries to cover the extended days
    const dateList = getDateArray(currentEndDate, subscription.endDate).map(date => ({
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

    // Reset nurse data for paused dates
    const pauseDateTimestamps = validPauseEntries.map(p => p.date.getTime());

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

    // Update nurse's booking status
    const bookingDoc = await Booking.findOne({ nurseId });
    if (bookingDoc) {
      for (const entry of validPauseEntries) {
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

    return res.status(200).json({
      message: "Subscription paused successfully",
      pauseDates: validPauseEntries,
      newEndDate: subscription.endDate
    });

  } catch (error) {
    console.error("Pause Subscription Error:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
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

    if (pauseDates.length > 3) {
      return res.status(400).json({ message: "You can only pause up to 3 dates" });
    }

    const parsedPauseDates = pauseDates.map(d => new Date(d));

    const subscription = await UserSubscription.findById(subscriptionId);
    if (!subscription) {
      return res.status(404).json({ message: "Subscription not found" });
    }

    const startDate = new Date(subscription.startDate);
    const currentEndDate = new Date(subscription.endDate);

    let validPauseEntries = parsedPauseDates
      .filter(date => date >= startDate && date <= currentEndDate)
      .map(date => ({
        date,
        reason
      }));

    // Remove duplicates
    const existingTimestamps = subscription.pauseDates.map(d => new Date(d.date).getTime());
    validPauseEntries = validPauseEntries.filter(
      entry => !existingTimestamps.includes(entry.date.getTime())
    );

    if (validPauseEntries.length === 0) {
      return res.status(400).json({ message: "No new valid pause dates to add" });
    }

    subscription.pauseDates.push(...validPauseEntries);
    subscription.isPaused = true;

    // Extend end date
    const extraDays = validPauseEntries.length;
    subscription.endDate.setDate(subscription.endDate.getDate() + extraDays);
    await subscription.save();

    // Slot Assignment
    const slotAssignment = await SlotAssignment.findOne({ subscriptionId: subscription._id });
    if (!slotAssignment) {
      return res.status(404).json({ message: "Slot assignment not found" });
    }

    const nurseId = slotAssignment.dates.find(d => d.primaryNurse)?.primaryNurse;
    if (!nurseId) {
      return res.status(404).json({ message: "No nurse assigned to this subscription" });
    }

    const primaryNurseData = await NurseModel.findById(nurseId);

    // Add new slot entries for extended days
    const dateList = getDateArray(currentEndDate, subscription.endDate).map(date => ({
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

    const pauseTimestamps = validPauseEntries.map(p => p.date.getTime());

    slotAssignment.dates = slotAssignment.dates.map(slot => {
      if (pauseTimestamps.includes(new Date(slot.date).getTime())) {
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
      for (const entry of validPauseEntries) {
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

    return res.status(200).json({
      message: "Subscription paused successfully",
      pauseDates: validPauseEntries,
      newEndDate: subscription.endDate
    });

  } catch (error) {
    console.error("Pause Subscription Error:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};



