const CarePackageSubscription = require("../../Models/UserSubscriptionModel");
const Nurse = require("../../Models/NurseModel");
const SlotAssignment = require("../../Models/SlotAssignmentModel");
const User = require("../../Models/UserModel");
const Baby = require("../../Models/BabyModel");
const CarePackage = require("../../Models/CarePackageModel");
const { generateOtp } = require("../../middlewares/handlers");
const SlotAssignmentModel = require("../../Models/SlotAssignmentModel");
const Booking = require("../../Models/Booking");
const { sendPushNotification } = require("../../middlewares/notification");
const notificationModel = require("../../Models/notificationModel");
const { oneHourBeforeNotification } = require('../../schedule_notification/scheduleNotification');
const { convertUtc } = require("../../util/changeTime");
const UserModel = require("../../Models/UserModel");
const SlotChangeRequest = require('../../Models/SlotChangeRequest');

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

exports.getAllSubscriptions = async (req, res) => {
  try {
    const subscriptions = await CarePackageSubscription.find({
      paymentStatus: "paid"
    })

      .populate("userId", "profile.fullName phoneNumber")
      .populate("babyId", "name")
      .populate("carePackageId", "name price").sort({ createdAt: -1 });

    const validSubs = subscriptions.filter(sub => sub.userId); // Remove deleted users

    const enhancedSubs = validSubs.map((sub) => {
      const endDate = new Date(sub.startDate);
      endDate.setDate(endDate.getDate() + sub.duration);
      const today = new Date();

      const timeDiff = endDate - today;
      const daysLeft = Math.floor(timeDiff / (1000 * 60 * 60 * 24)) + 1;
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
  //for local delete purpose
  //  const nurseId = "68a809264bc1ba6eb1c7b900"; 
  //   const timeSlot = "3:00PM - 7:00PM";
  //   await Booking.updateMany(
  //     { nurseId, "bookings.timeSlot": timeSlot },
  //     { $pull: { bookings: { timeSlot } } }
  //   );

  res.render("assignNurse", {
    subscription,
    success: req.flash('success'),
    error: req.flash('error')
  });
};




exports.assignNurseToSlot = async (req, res) => {
  try {
    const { primaryNurse, backupNurse } = req.body;
    const subscriptionId = req.params.id;

    // Fetch subscription
    const subscription = await CarePackageSubscription.findById(subscriptionId);
    if (!subscription) {
      req.flash("error", "Subscription not found!");
      return res.redirect("/admin/allSubscriptions");
    }

    const { startDate, endDate, userId, babyId, carePackageId, selectedTimeSlot } = subscription;

    // Fetch related data
    const user = await User.findById(userId);
    const baby = await Baby.findById(babyId);
    const carePackage = await CarePackage.findById(carePackageId);
    const primaryNurseData = await Nurse.findById(primaryNurse);
    const backupNurseData = backupNurse ? await Nurse.findById(backupNurse) : null;

    // Generate date list from subscription
    const allDates = getDateArray(startDate, endDate);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Fetch existing slot assignment
    let slotAssignment = await SlotAssignmentModel.findOne({ subscriptionId, babyId });

    let finalDateList = [];

    if (slotAssignment) {
      // KEEP COMPLETED DAYS, UPDATE ONLY FUTURE DAYS
      finalDateList = slotAssignment.dates.map(d => {
        const dateOnly = new Date(d.date);
        dateOnly.setHours(0, 0, 0, 0);

        // Keep completed days
        if (dateOnly < today) {
          return d;
        }

        // Update future days
        return {
          ...d,
          primaryNurse,
          primaryNurseName: primaryNurseData?.profile?.fullName || "N/A",
          backupNurse: backupNurse || null,
          backupNurseName: backupNurseData?.profile?.fullName || null,
          checkInOtp: generateOtp(),
          checkOutOtp: null
        };
      });
    } else {
      // FIRST TIME ASSIGNMENT — assign for all days
      finalDateList = allDates.map(date => ({
        date,
        timeSlot: selectedTimeSlot,
        primaryNurse,
        primaryNurseName: primaryNurseData?.profile?.fullName || "N/A",
        backupNurse: backupNurse || null,
        backupNurseName: backupNurseData?.profile?.fullName || null,
        isCheckInCompleted: false,
        isCheckoutCompleted: false,
        checkInOtp: generateOtp(),
        checkOutOtp: null
      }));
    }

    // Save updated slot assignment
    if (!slotAssignment) {
      slotAssignment = new SlotAssignmentModel({
        subscriptionId,
        userId,
        userName: user?.profile?.fullName || "N/A",
        babyId,
        babyName: baby?.name || "N/A",
        packageName: carePackage?.name || "N/A",
        timeSlot: selectedTimeSlot,
        dates: finalDateList,
      });
    } else {
      slotAssignment.userId = userId;
      slotAssignment.userName = user?.profile?.fullName || "N/A";
      slotAssignment.babyId = babyId;
      slotAssignment.babyName = baby?.name || "N/A";
      slotAssignment.packageName = carePackage?.name || "N/A";
      slotAssignment.timeSlot = selectedTimeSlot;
      slotAssignment.dates = finalDateList;
    }

    await slotAssignment.save();

    // Remove OLD FUTURE BOOKINGS for previous nurse
    if (slotAssignment) {
      const prevNurseId = slotAssignment.dates[0]?.primaryNurse;

      if (prevNurseId && prevNurseId !== primaryNurse) {
        await Booking.updateOne(
          { nurseId: prevNurseId },
          { $pull: { bookings: { date: { $gte: today } } } }
        );
      }
    }

    // BOOKING FOR NEW NURSE ONLY FOR FUTURE DATES
    const futureBookingData = finalDateList
      .filter(d => new Date(d.date) >= today)
      .map(d => ({
        date: d.date,
        timeSlot: d.timeSlot,
        status: "booked",
      }));

    let nurseBooking = await Booking.findOne({ nurseId: primaryNurse });

    if (!nurseBooking) {
      nurseBooking = new Booking({
        nurseId: primaryNurse,
        bookings: futureBookingData,
      });
    } else {
      nurseBooking.bookings.push(...futureBookingData);
    }

    await nurseBooking.save();

    // Update subscription status
    await CarePackageSubscription.findByIdAndUpdate(subscriptionId, {
      isNurseAssigned: true,
    });

    // Update primary nurse status
    await Nurse.findByIdAndUpdate(primaryNurse, { status: "Assigned" });

    // Remove slot-change request if exists
    const slotChangeReq = await SlotChangeRequest.findOne({ subscriptionId, status: "NursenotAssigned" });
    if (slotChangeReq) {
      await SlotChangeRequest.findByIdAndDelete(slotChangeReq._id);
    }

    // Notifications — USER
    const title = "Nurse Assignment Update";

    if (user?.fcmToken) {
      const body = `A nurse (${primaryNurseData?.profile?.fullName || "N/A"}) has been assigned to your care package (${carePackage?.name}).`;

      const response = await sendPushNotification(
        user._id,
        user.fcmToken,
        user.fcmTokenType,
        title,
        body,
        { type: "nurseAssignment", role: "user", subscriptionId }
      );

      await notificationModel.create({
        title,
        body,
        recipients: [
          {
            userId: user._id,
            fcmToken: user.fcmToken,
            fcmTokenType: user.fcmTokenType,
            responseId: response.responseId || null,
            read: false,
          },
        ],
        status: response.success ? "sent" : "failed",
      });
    }

    // Notifications — NURSE
    if (primaryNurseData?.fcmToken) {
      const body = `You have been assigned to a new user (${user?.profile?.fullName || "N/A"}) for package (${carePackage?.name}).`;

      const response = await sendPushNotification(
        primaryNurseData._id,
        primaryNurseData.fcmToken,
        primaryNurseData.fcmTokenType,
        title,
        body,
        { type: "nurseAssignment", role: "nurse", subscriptionId }
      );

      await notificationModel.create({
        title,
        body,
        recipients: [
          {
            userId: primaryNurseData._id,
            fcmToken: primaryNurseData.fcmToken,
            fcmTokenType: primaryNurseData.fcmTokenType,
            responseId: response.responseId || null,
            read: false,
          },
        ],
        status: response.success ? "sent" : "failed",
      });
    }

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
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        flashMessage: "Start date and end date are required",
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    // 1️⃣ Fetch all approved nurses (Assigned also allowed)
    const allNurses = await Nurse.find({ isApproved: true });

    // 2️⃣ Fetch bookings that are actually BUSY (ignore PAUSED)
    const busyBookings = await Booking.find({
      bookings: {
        $elemMatch: {
          date: { $gte: start, $lte: end },
          status: { $in: ["booked", "sick-leave", "casual-leave"] },
        },
      },
    });

    // 3️⃣ Identify BUSY nurse IDs
    const busyNurseIds = new Set(
      busyBookings.map((b) => b.nurseId.toString())
    );

    // 4️⃣ Filter AVAILABLE nurses (not busy)
    const availableNurses = allNurses.filter(
      (nurse) => !busyNurseIds.has(nurse._id.toString())
    );

    // 5️⃣ Format data
    const nurses = availableNurses.map((n) => ({
      _id: n._id,
      profile: {
        specialization: n.profile.specialization,
        fullName: n.profile.fullName,
      },
      availableTimes: Array.isArray(n.profile.time)
        ? n.profile.time
        : n.profile.time
        ? [n.profile.time]
        : [],
      bookedSlots: [], // Because these nurses are available
    }));

    return res.status(200).json({
      flashMessage: "Available nurses fetched successfully",
      nurses,
    });
  } catch (err) {
    console.error("Available nurse error:", err);
    return res.status(500).json({
      flashMessage: "Something went wrong, please try again later",
    });
  }
};




// ─── EMERGENCY REPLACE ──────────────────────────────────────────────────────

exports.getEmergencyReplace = async (req, res) => {
  try {
    const { id } = req.params;
    const subscription = await CarePackageSubscription.findById(id)
      .populate("userId", "profile.fullName")
      .populate("babyId", "name")
      .populate("carePackageId", "name");

    if (!subscription) {
      req.flash("error", "Subscription not found");
      return res.redirect("/admin/allSubscriptions");
    }

    const slotAssignment = await SlotAssignment.findOne({ subscriptionId: id });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Find today's (or next upcoming) date entry that hasn't been checked out
    let targetEntry = null;
    if (slotAssignment) {
      targetEntry = slotAssignment.dates.find(d => {
        const dDate = new Date(d.date);
        dDate.setHours(0, 0, 0, 0);
        return dDate.getTime() === today.getTime() && !d.isCheckoutCompleted && !d.isPaused;
      });
      // fallback: next future uncompleted day
      if (!targetEntry) {
        targetEntry = slotAssignment.dates.find(d => {
          const dDate = new Date(d.date);
          dDate.setHours(0, 0, 0, 0);
          return dDate >= today && !d.isCheckoutCompleted && !d.isPaused;
        });
      }
    }

    const allNurses = await Nurse.find({ isApproved: true });

    res.render("emergencyReplace", {
      subscription,
      slotAssignment,
      targetEntry: targetEntry ? {
        date: targetEntry.date,
        primaryNurseId: targetEntry.primaryNurse ? targetEntry.primaryNurse.toString() : null,
        primaryNurseName: targetEntry.primaryNurseName || "Not Assigned",
        timeSlot: targetEntry.timeSlot,
      } : null,
      allNurses,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (err) {
    console.error("Emergency Replace GET error:", err);
    req.flash("error", "Something went wrong.");
    res.redirect("/admin/allSubscriptions");
  }
};

exports.processEmergencyReplace = async (req, res) => {
  try {
    const { id } = req.params;
    const { newNurseId, targetDate } = req.body;

    if (!newNurseId || !targetDate) {
      req.flash("error", "Please select a nurse and date.");
      return res.redirect(`/admin/subscription/${id}/emergency-replace`);
    }

    const subscription = await CarePackageSubscription.findById(id)
      .populate("userId")
      .populate("carePackageId", "name");

    if (!subscription) {
      req.flash("error", "Subscription not found.");
      return res.redirect("/admin/allSubscriptions");
    }

    const slotAssignment = await SlotAssignment.findOne({ subscriptionId: id });
    if (!slotAssignment) {
      req.flash("error", "No slot assignment found for this subscription.");
      return res.redirect(`/admin/subscription/${id}/emergency-replace`);
    }

    const replacementDate = new Date(targetDate);
    replacementDate.setHours(0, 0, 0, 0);

    const dateIndex = slotAssignment.dates.findIndex(d => {
      const dDate = new Date(d.date);
      dDate.setHours(0, 0, 0, 0);
      return dDate.getTime() === replacementDate.getTime();
    });

    if (dateIndex === -1) {
      req.flash("error", "No assignment found for the selected date.");
      return res.redirect(`/admin/subscription/${id}/emergency-replace`);
    }

    const dateEntry = slotAssignment.dates[dateIndex];
    const oldNurseId = dateEntry.primaryNurse ? dateEntry.primaryNurse.toString() : null;

    const newNurse = await Nurse.findById(newNurseId);
    if (!newNurse) {
      req.flash("error", "Selected nurse not found.");
      return res.redirect(`/admin/subscription/${id}/emergency-replace`);
    }

    // Update that specific date entry
    slotAssignment.dates[dateIndex].primaryNurse = newNurseId;
    slotAssignment.dates[dateIndex].primaryNurseName = newNurse.profile?.fullName || "N/A";
    slotAssignment.dates[dateIndex].isAnotherNurseAssigned = true;
    slotAssignment.dates[dateIndex].checkInOtp = generateOtp();
    slotAssignment.markModified("dates");
    await slotAssignment.save();

    // Remove that date from old nurse's bookings
    if (oldNurseId && oldNurseId !== newNurseId) {
      await Booking.updateOne(
        { nurseId: oldNurseId },
        { $pull: { bookings: { date: replacementDate } } }
      );
    }

    // Add that date to new nurse's bookings
    let newNurseBooking = await Booking.findOne({ nurseId: newNurseId });
    if (!newNurseBooking) {
      newNurseBooking = new Booking({
        nurseId: newNurseId,
        bookings: [{ date: replacementDate, timeSlot: dateEntry.timeSlot, status: "booked" }],
      });
    } else {
      newNurseBooking.bookings.push({ date: replacementDate, timeSlot: dateEntry.timeSlot, status: "booked" });
    }
    await newNurseBooking.save();

    const user = subscription.userId;
    const carePackage = subscription.carePackageId;
    const dateStr = replacementDate.toDateString();

    // Notify user
    if (user?.fcmToken) {
      const body = `Your care staff has been changed for ${dateStr}. ${newNurse.profile?.fullName || "A new nurse"} will be attending.`;
      const title = "Staff Replacement Update";
      const response = await sendPushNotification(
        user._id, user.fcmToken, user.fcmTokenType, title, body,
        { type: "emergencyReplace", role: "user", subscriptionId: id }
      );
      await notificationModel.create({
        title, body,
        recipients: [{ userId: user._id, fcmToken: user.fcmToken, fcmTokenType: user.fcmTokenType, responseId: response.responseId || null, read: false }],
        status: response.success ? "sent" : "failed",
      });
    }

    // Notify new nurse
    if (newNurse?.fcmToken) {
      const body = `You have been assigned as emergency replacement for ${user?.profile?.fullName || "a user"} on ${dateStr}. Package: ${carePackage?.name || "N/A"}.`;
      const title = "Emergency Assignment";
      const response = await sendPushNotification(
        newNurse._id, newNurse.fcmToken, newNurse.fcmTokenType, title, body,
        { type: "emergencyReplace", role: "nurse", subscriptionId: id }
      );
      await notificationModel.create({
        title, body,
        recipients: [{ userId: newNurse._id, fcmToken: newNurse.fcmToken, fcmTokenType: newNurse.fcmTokenType, responseId: response.responseId || null, read: false }],
        status: response.success ? "sent" : "failed",
      });
    }

    req.flash("success", `Nurse replaced successfully for ${dateStr}. Notifications sent.`);
    res.redirect("/admin/allSubscriptions");

  } catch (err) {
    console.error("Emergency Replace POST error:", err);
    req.flash("error", "Something went wrong during emergency replacement.");
    res.redirect("/admin/allSubscriptions");
  }
};

// exports.getAvailableNurses = async (req, res) => {
//   try {
//     const { startDate, endDate } = req.query;
//     const start = new Date(startDate);
//     const end = new Date(endDate);
//     if (!startDate || !endDate) {
//       return res.status(400).json({ flashMessage: "Start date and end date are required" });
//     }
//     const allNurses = await Nurse.find({ isApproved: true });
//     // console.log("All nurses:", allNurses);
//     const bookings = await Booking.find({
//       bookings: {
//         $elemMatch: {
//           date: { $gte: start, $lte: end }
//         }
//       }
//     });
//     // Map nurse bookings
//     const nurseBookingMap = {};
//     bookings.forEach(b => {
//       nurseBookingMap[b.nurseId.toString()] = b.bookings.filter(slot =>
//         slot.date >= start && slot.date <= end
//       );
//     });
//     const nurses = allNurses.map(n => ({
//       _id: n._id,
//       profile: n.profile,
//       availableTimes: Array.isArray(n.profile.time) ? n.profile.time : (n.profile.time ? [n.profile.time] : []),
//       bookedSlots: nurseBookingMap[n._id.toString()] || []
//     }));
//     console.log("Nurses with bookings:", nurses);
//     if (nurses.length === 0) {
//       return res.status(200).json({
//         flashMessage: "No available nurses found for the selected date range",
//         nurses: []
//       });
//     }
//     return res.status(200).json({
//       flashMessage: "Available nurses fetched successfully",
//       nurses
//     });
//   } catch (err) {
//     console.error("Available nurse error:", err);
//     return res.status(500).json({ flashMessage: "Something went wrong, please try again later" });
//   }
// };










