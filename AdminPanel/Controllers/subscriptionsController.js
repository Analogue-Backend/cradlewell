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

  res.render("assignNurse", { subscription });
};

exports.assignNurseToSlot = async (req, res) => {
  try {
    const { primaryNurse, backupNurse, startDate, endDate } = req.body;
    const subscriptionId = req.params.id;

    const subscription = await CarePackageSubscription.findById(subscriptionId);
    if (!subscription) return res.status(404).send("Subscription not found");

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


exports.getAvailableNurses = async (req, res) => {
  try {
    const { timeSlot, startDate, endDate } = req.query;
    console.log("Requested Time Slot:", timeSlot);

    // Find slot assignments that overlap the given date range and time
    const overlappingAssignments = await SlotAssignment.find({
      timeSlot,
      "dateRange.start": { $lte: new Date(endDate) },
      "dateRange.end": { $gte: new Date(startDate) }
    });

    const busyNurseIds = overlappingAssignments.flatMap(a => [
      a.primaryNurse?.toString(),
      a.backupNurse?.toString()
    ]).filter(Boolean);

    // Fetch nurses not in busy list and match the time slot
    const availableNurses = await Nurse.find({
      _id: { $nin: busyNurseIds },
      "profile.time": timeSlot // ✅ updated field
    });

    res.json(availableNurses);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error fetching nurses" });
  }
};

