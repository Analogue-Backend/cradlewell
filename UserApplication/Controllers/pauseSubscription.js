const UserSubscription = require("../../Models/UserSubscriptionModel");
const SlotAssignment = require("../../Models/SlotAssignmentModel");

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
    const { pauseDates } = req.body;

    if (!pauseDates || !Array.isArray(pauseDates) || pauseDates.length === 0) {
      return res.status(400).json({ message: "Pause dates are required" });
    }

    if (pauseDates.length > 3) {
      return res.status(400).json({ message: "You can only pause up to 3 dates" });
    }

    const subscription = await UserSubscription.findById(subscriptionId);
    if (!subscription) {
      return res.status(404).json({ message: "Subscription not found" });
    }

    const startDate = new Date(subscription.startDate);
    const currentEndDate = new Date(subscription.endDate);

    // return res.status(200).json({ startDate, currentEndDate });

    let pauseDatesParsed = pauseDates.map(d => new Date(d));
    pauseDatesParsed = pauseDatesParsed.filter(
      date => date >= startDate && date <= currentEndDate
    );

    if (pauseDatesParsed.length === 0) {
      return res.status(400).json({ message: "No valid pause dates within subscription period" });
    }

    // Remove already existing pauses
    const existingPauseTimestamps = subscription.pauseDates.map(d => d.getTime());
    pauseDatesParsed = pauseDatesParsed.filter(
      date => !existingPauseTimestamps.includes(date.getTime())
    );

    if (pauseDatesParsed.length === 0) {
      return res.status(400).json({ message: "All provided dates are already paused" });
    }

    // Update subscription
    subscription.pauseDates.push(...pauseDatesParsed);
    subscription.isPaused = true;

    const extraDays = pauseDatesParsed.length;
    subscription.endDate = new Date(currentEndDate.setDate(currentEndDate.getDate() + extraDays));
    await subscription.save();

    const slotAssignment = await SlotAssignment.findOne({ subscriptionId: subscription._id });
    const primaryNurseData = await NurseModel.findById(slotAssignment.dates[0].primaryNurse);
    const user = await UserModel.findById(subscription.userId);
    const baby = await BabyModel.findById(subscription.babyId);
    const carePackage = await CarePackageModel.findById(subscription.carePackageId);


    const dateList = getDateArray(currentEndDate, subscription.endDate).map(date => ({
      date,
      timeSlot: subscription.selectedTimeSlot,
      primaryNurse: slotAssignment.dates[0].primaryNurse,
      primaryNurseName: primaryNurseData?.profile?.fullName || "N/A",
      backupNurse: null,
      backupNurseName: null,
      isCheckInCompleted: false,
      isCheckoutCompleted: false,
      checkInOtp: generateOtp(),
      checkOutOtp: null
    }));

    slotAssignment.dates.push(...dateList)
    await slotAssignment.save();
    // await SlotAssignment.create({
    //   subscriptionId,
    //   userId: subscription.userId,
    //   userName: user?.profile?.fullName || "N/A",
    //   babyId: subscription.babyId,
    //   babyName: baby?.name || "N/A",
    //   packageName: carePackage?.name || "N/A",
    //   timeSlot: subscription.selectedTimeSlot,
    //   dates: dateList,
    // });

    // Update slot assignment (reset nurse details for paused dates)
    if (slotAssignment) {
      slotAssignment.dates = await Promise.all(slotAssignment.dates.map(slot => {
        if (pauseDatesParsed.some(d => d.getTime() === new Date(slot.date).getTime())) {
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
            isNurseLeave: true,
            isAnotherNurseAssigned: false
          };
        }
        return slot;
      }));
      await slotAssignment.save();
    }

    return res.status(200).json({
      message: "Subscription paused successfully",
      pauseDates: pauseDatesParsed,
      newEndDate: subscription.endDate
    });

  } catch (error) {
    console.error("Pause Subscription Error:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

