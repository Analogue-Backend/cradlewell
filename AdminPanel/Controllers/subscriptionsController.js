const CarePackageSubscription = require("../../Models/UserSubscriptionModel");
const Nurse = require("../../Models/NurseModel");
const SlotAssignment = require("../../Models/SlotAssignmentModel");
const User = require("../../Models/UserModel");
const Baby = require("../../Models/BabyModel");
const CarePackage = require("../../Models/CarePackageModel");
const { generateOtp } = require("../../middlewares/handlers");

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



// Utility: Convert time to minutes from midnight
const timeToMinutes = (timeStr) => {
  const [time, modifier] = timeStr.split(" ");
  let [hours, minutes] = time.split(":").map(Number);
  if (modifier === "PM" && hours !== 12) hours += 12;
  if (modifier === "AM" && hours === 12) hours = 0;
  return hours * 60 + (minutes || 0);
};

// Utility: Parse "9:00 AM - 12:00 PM" to [540, 720]
const parseTimeRange = (rangeStr) => {
  const [start, end] = rangeStr.split(" - ").map(t => t.trim());
  return [timeToMinutes(start), timeToMinutes(end)];
};

// ✅ GET all subscriptions
exports.getAllSubscriptions = async (req, res) => {
  try {
    const subscriptions = await CarePackageSubscription.find()
      .populate("userId", "profile.fullName phoneNumber")
      .populate("babyId", "name")
      .populate("carePackageId", "name price");

    const validSubs = subscriptions.filter(sub => sub.userId); // Remove deleted users

    const enhancedSubs = validSubs.map((sub) => {
      const endDate = new Date(sub.startDate);
      endDate.setDate(endDate.getDate() + sub.duration);
      const today = new Date();

      const timeDiff = endDate - today;
      const daysLeft = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
      const hoursLeft = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

      return {
        ...sub.toObject(),
        daysLeft: daysLeft > 0 ? daysLeft : 0,
        hoursLeft: hoursLeft > 0 ? hoursLeft : 0,
        amountInRupees: sub.amountPaid ? sub.amountPaid / 100 : null,
      };
    });

    res.render("allSubscriptions", {
      subscriptions: enhancedSubs,
      success: req.flash('success'),
      error: req.flash('error')
    });
  } catch (error) {
    console.error("Error fetching subscriptions:", error);
    res.status(500).send("Internal Server Error");
  }
};

// ✅ View subscription and render nurse assignment page
exports.viewSubscriptionAndAssignNurse = async (req, res) => {
  const subscriptionId = req.params.id;
  const subscription = await CarePackageSubscription.findById(subscriptionId)
    .populate("userId babyId carePackageId");

  if (!subscription) {
    req.flash("error", "Subscription not found");
    return res.redirect("/admin/allSubscriptions");
  }

  res.render("assignNurse", {
    subscription,
    success: req.flash('success'),
    error: req.flash('error')
  });
};

// ✅ Assign nurse to individual dates (no date range object)
exports.assignNurseToSlot = async (req, res) => {
  try {
    const { primaryNurse, backupNurse } = req.body;
    const subscriptionId = req.params.id;

    const subscription = await CarePackageSubscription.findById(subscriptionId);
    if (!subscription) {
      return res.redirect("/admin/allSubscriptions");
    }

    if (subscription.isNurseAssigned) {
      req.flash("error", "Nurse already assigned to this user.");
      return res.redirect("/admin/allSubscriptions");
    }

    // ✅ Use startDate and endDate from the subscription
    const startDate = subscription.startDate;
    const endDate = subscription.endDate;

    const user = await User.findById(subscription.userId);
    const baby = await Baby.findById(subscription.babyId);
    const carePackage = await CarePackage.findById(subscription.carePackageId);
    const primaryNurseData = await Nurse.findById(primaryNurse);
    const backupNurseData = backupNurse ? await Nurse.findById(backupNurse) : null;

    const dateList = getDateArray(startDate, endDate).map(date => ({
      date,
      timeSlot: subscription.selectedTimeSlot,
      primaryNurse,
      primaryNurseName: primaryNurseData?.profile?.fullName || "N/A",
      backupNurse: backupNurse || null,
      backupNurseName: backupNurseData?.profile?.fullName || null,
      isCheckInCompleted: false,
      isCheckoutCompleted: false,
      checkInOtp: generateOtp(),
      checkOutOtp: null
    }));

    await SlotAssignment.create({
      subscriptionId,
      userId: subscription.userId,
      userName: user?.profile?.fullName || "N/A",
      babyId: subscription.babyId,
      babyName: baby?.name || "N/A",
      packageName: carePackage?.name || "N/A",
      timeSlot: subscription.selectedTimeSlot,
      dates: dateList,
    });

    await CarePackageSubscription.findByIdAndUpdate(subscriptionId, {
      isNurseAssigned: true,
    });

    req.flash("success", "Nurse assigned successfully!");
    res.redirect("/admin/allSubscriptions");
  } catch (err) {
    console.error("Assignment error:", err);
    req.flash("error", "Something went wrong during assignment.");
    res.redirect("/admin/allSubscriptions");
  }
};


// ✅ Check available nurses for date range and timeslot
// exports.getAvailableNurses = async (req, res) => {
//   try {
//     const { timeSlot, startDate, endDate } = req.query;

//     if (!timeSlot || !startDate || !endDate) {
//       return res.status(400).json({ error: "Missing required fields" });
//     }

//     const [requestedStartMin, requestedEndMin] = parseTimeRange(timeSlot);
//     const dateList = getDateArray(startDate, endDate);

//     const overlappingAssignments = await SlotAssignment.find({
//       dates: {
//         $elemMatch: {
//           date: { $in: dateList },
//           timeSlot: timeSlot
//         }
//       }
//     });

//     const busyNurseIds = overlappingAssignments.flatMap(assign => [
//       assign.primaryNurse?.toString(),
//       assign.backupNurse?.toString()
//     ]).filter(Boolean);

//     const nurses = await Nurse.find({ _id: { $nin: busyNurseIds } }).lean();

//     const availableNurses = nurses.filter(nurse => {
//       const timeRange = nurse?.profile?.time; // e.g., "9:00AM - 1:00PM"
//       if (!timeRange) return false;

//       const [fromTime, toTime] = timeRange.split(" - ");
//       if (!fromTime || !toTime) return false;

//       const nurseStartMin = timeToMinutes(fromTime.trim());
//       const nurseEndMin = timeToMinutes(toTime.trim());

//       return nurseStartMin <= requestedStartMin && nurseEndMin >= requestedEndMin;
//     });

//     console.log("Available Nurses:", availableNurses);

//     if (availableNurses.length === 0) {
//       req.flash("error", "No nurses available for the selected time slot.");
//       return res.redirect("/admin/allSubscriptions"); // ✅ Fix applied here
//     }

//     return res.status(200).json(availableNurses); // ✅ return added for consistency
//   } catch (err) {
//     console.error("Error in getAvailableNurses:", err);
//     return res.status(500).json({ error: "Internal Server Error" });
//   }
// };



exports.getAvailableNurses = async (req, res) => {
  try {
    const { timeSlot, startDate, endDate } = req.query;

    if (!timeSlot || !startDate || !endDate) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const [requestedStartMin, requestedEndMin] = parseTimeRange(timeSlot);
    const dateList = getDateArray(startDate, endDate);

    const overlappingAssignments = await SlotAssignment.find({
      dates: {
        $elemMatch: {
          date: { $in: dateList },
          timeSlot: timeSlot
        }
      }
    });

    const busyNurseIds = overlappingAssignments.flatMap(assign => [
      assign.primaryNurse?.toString(),
      assign.backupNurse?.toString()
    ]).filter(Boolean);

    const nurses = await Nurse.find({ _id: { $nin: busyNurseIds } })
      .populate('profile')
      .lean();

    const availableNurses = nurses.filter(nurse => {
      const timeRange = nurse?.profile?.time;
      if (!timeRange) return false;

      const [fromTime, toTime] = timeRange.split(" - ");
      if (!fromTime || !toTime) return false;

      const nurseStartMin = timeToMinutes(fromTime.trim());
      const nurseEndMin = timeToMinutes(toTime.trim());

      return nurseStartMin <= requestedStartMin && nurseEndMin >= requestedEndMin;
    });
    // console.log("Available Nurses:", availableNurses);

    return res.status(200).json({
      success: true,
      nurses: availableNurses
    });
  } catch (err) {
    console.error("Error in getAvailableNurses:", err);
    return res.status(500).json({ 
      success: false,
      error: "Internal Server Error" 
    });
  }
};


