const CarePackageSubscription = require("../../Models/UserSubscriptionModel");
const Nurse = require("../../Models/NurseModel")
const  SlotAssignment = require("../../Models/SlotAssignmentModel")
const User = require("../../Models/UserModel");
const Baby = require("../../Models/BabyModel");
const CarePackage = require("../../Models/CarePackageModel");


exports.getAllSubscriptions = async (req, res) => {
  try {
    const subscriptions = await CarePackageSubscription.find()
      .populate("userId", "profile.fullName phoneNumber")
      .populate("babyId", "name")
      .populate("carePackageId", "name price");

    // Filter out subscriptions whose user is deleted (userId will be null)
    const validSubs = subscriptions.filter(sub => sub.userId);

    const enhancedSubs = validSubs.map((sub) => {
      const endDate = new Date(sub.startDate);
      endDate.setDate(endDate.getDate() + sub.duration);

      const timeDiff = endDate - sub.startDate ;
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

exports.assignNurseToSlot = async (req, res) => {
  try {
    const { primaryNurse, backupNurse, startDate, endDate } = req.body;
    const subscriptionId = req.params.id;

    const subscription = await CarePackageSubscription.findById(subscriptionId);
    if (!subscription) {
       req.flash("error", "Subscription not found.");
       return res.redirect("/admin/allSubscriptions");
    }
    if (subscription.isNurseAssigned) {
      req.flash("error", "Nurse already assigned to this user.");
      return res.redirect("/admin/allSubscriptions");
    }

    const user = await User.findById(subscription.userId);
    const baby = await Baby.findById(subscription.babyId);
    const carePackage = await CarePackage.findById(subscription.carePackageId);
    console.log(subscription.carePackageId)

    const primaryNurseData = await Nurse.findById(primaryNurse);
    const backupNurseData = backupNurse ? await Nurse.findById(backupNurse) : null;
    console.log("Care Package:", carePackage?.name);


    await SlotAssignment.create({
      subscriptionId,
      userId: subscription.userId,
      userName: user?.profile?.fullName || "N/A",
      babyId: subscription.babyId,
      babyName: baby?.name || "N/A",
      packageName: carePackage?.name || "N/A",
      timeSlot: subscription.selectedTimeSlot,
      dateRange: {
        start: new Date(startDate),
        end: new Date(endDate)
      },
      primaryNurse,
      primaryNurseName: primaryNurseData?.profile?.fullName || "N/A",
      backupNurse: backupNurse || null,
      backupNurseName: backupNurseData?.profile?.fullName || null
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


// Convert "1:00 PM - 5:00 PM" → [780, 1020] (minutes)
const parseTimeRange = (rangeStr) => {
  const [start, end] = rangeStr.split(" - ").map(t => t.trim());
  return [timeToMinutes(start), timeToMinutes(end)];
};

// Convert "9:00 AM" or "5:00 PM" → minutes since midnight
const timeToMinutes = (timeStr) => {
  const [time, modifier] = timeStr.split(" ");
  let [hours, minutes] = time.split(":").map(Number);
  if (modifier === "PM" && hours !== 12) hours += 12;
  if (modifier === "AM" && hours === 12) hours = 0;
  return hours * 60 + (minutes || 0);
};

exports.getAvailableNurses = async (req, res) => {
  try {
    const { timeSlot, startDate, endDate } = req.query;

    if (!timeSlot || !startDate || !endDate) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const [requestedStartMin, requestedEndMin] = parseTimeRange(timeSlot);

    // Step 1: Find overlapping slot assignments
    const overlappingAssignments = await SlotAssignment.find({
      "dateRange.start": { $lte: new Date(endDate) },
      "dateRange.end": { $gte: new Date(startDate) },
    });

    const busyNurseIds = overlappingAssignments.filter(assign => {
      const [assignStart, assignEnd] = parseTimeRange(assign.timeSlot);
      return requestedStartMin < assignEnd && requestedEndMin > assignStart;
    }).flatMap(assign => [
      assign.primaryNurse?.toString(),
      assign.backupNurse?.toString()
    ]).filter(Boolean);

    // Step 2: Get all nurses not in busy list
    const nurses = await Nurse.find({ _id: { $nin: busyNurseIds } }).lean();

    // Step 3: Check availability time (AM/PM strings)
    const availableNurses = nurses.filter(nurse => {
      const from = nurse?.profile?.availableTime?.from;
      const to = nurse?.profile?.availableTime?.to;

      if (!from || !to) return true; // allow if no availability set

      const availableStartMin = timeToMinutes(from);
      const availableEndMin = timeToMinutes(to);

      return availableStartMin <= requestedStartMin && availableEndMin >= requestedEndMin;
    });

    res.status(200).json(availableNurses);
  } catch (err) {
    console.error("Error in getAvailableNurses:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};




