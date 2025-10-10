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
      const daysLeft = Math.floor(timeDiff / (1000 * 60 * 60 * 24))+1;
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

    // Generate date list for slot assignment
    const dateList = getDateArray(startDate, endDate).map(date => ({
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

    // --------------- Check if primary nurse is already booked ---------------
    const existingBooking = await Booking.findOne({ nurseId: primaryNurse });
    const conflict = existingBooking?.bookings.some(b =>
      dateList.some(d =>
        new Date(b.date).toISOString().split('T')[0] === new Date(d.date).toISOString().split('T')[0] &&
        b.timeSlot === d.timeSlot
      )
    );

    if (conflict) {
      req.flash("error", "Primary nurse is already assigned to another user in this time slot.");
      return res.redirect("/admin/allSubscriptions");
    }
  
    let slotAssignment = await SlotAssignmentModel.findOne({ subscriptionId, babyId });
    if (!slotAssignment) {
      slotAssignment = new SlotAssignmentModel({
        subscriptionId,
        userId,
        userName: user?.profile?.fullName || "N/A",
        babyId,
        babyName: baby?.name || "N/A",
        packageName: carePackage?.name || "N/A",
        timeSlot: selectedTimeSlot,
        dates: dateList,
      });
    } else {
      slotAssignment.userId = userId;
      slotAssignment.userName = user?.profile?.fullName || "N/A";
      slotAssignment.babyId = babyId;
      slotAssignment.babyName = baby?.name || "N/A";
      slotAssignment.packageName = carePackage?.name || "N/A";
      slotAssignment.timeSlot = selectedTimeSlot;
      slotAssignment.dates = dateList;
    }

    await slotAssignment.save();

    // Update subscription and nurse status
    await CarePackageSubscription.findByIdAndUpdate(subscriptionId, { isNurseAssigned: true });
    await Nurse.findByIdAndUpdate(primaryNurse, { status: "Assigned" });

    // Booking handling
    const bookingData = dateList.map(d => ({
      date: d.date,
      timeSlot: d.timeSlot,
      status: "booked"
    }));

    let nurseBooking = await Booking.findOne({ nurseId: primaryNurse });
    if (!nurseBooking) {
      nurseBooking = new Booking({
        nurseId: primaryNurse,
        bookings: bookingData
      });
    } else {
      nurseBooking.bookings.push(...bookingData);
    }
    await nurseBooking.save();

    // Update user subscription status
    if (user) {
      user.subscriptionStatus = "assigned";
      await user.save();
    }

    // Notifications
    const title = "Nurse Assignment Update";

    if (user?.fcmToken && user?.fcmTokenType) {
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
        type: "nurseAssignment",
      });
    }

    if (primaryNurseData?.fcmToken && primaryNurseData?.fcmTokenType) {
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
        type: "nurseAssignment",
      });
    }

    // One hour before notification scheduling
    // if (primaryNurseData?.fcmToken && primaryNurseData?.fcmTokenType && user?.fcmToken && user?.fcmTokenType) {
    //   await Promise.all(dateList.map(async (dateTime) => {
    //     const dateStr = dateTime.date instanceof Date
    //       ? dateTime.date.toISOString().split('T')[0]
    //       : dateTime.date.split('T')[0];
    //     const changeDateTime = convertUtc(dateStr, dateTime?.timeSlot.split("-")[0]);
    //     await oneHourBeforeNotification(changeDateTime, primaryNurseData._id, subscriptionId, user._id);
    //   }));
    // }

    req.flash("success", "Nurse assigned successfully!");
    res.redirect("/admin/allSubscriptions");

  } catch (err) {
    console.error("Assignment error:", err);
    req.flash("error", "Something went wrong during assignment.");
    res.redirect("/admin/allSubscriptions");
  }
};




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

//     const nurses = await Nurse.find({ _id: { $nin: busyNurseIds } })
//       .populate('profile')
//       .lean();

//     const availableNurses = nurses.filter(nurse => {
//       const timeRange = nurse?.profile?.time;
//       if (!timeRange) return false;

//       const [fromTime, toTime] = timeRange.split(" - ");
//       if (!fromTime || !toTime) return false;

//       const nurseStartMin = timeToMinutes(fromTime.trim());
//       const nurseEndMin = timeToMinutes(toTime.trim());

//       return nurseStartMin <= requestedStartMin && nurseEndMin >= requestedEndMin;
//     });
//     // console.log("Available Nurses:", availableNurses);

//     return res.status(200).json({
//       success: true,
//       nurses: availableNurses
//     });
//   } catch (err) {
//     console.error("Error in getAvailableNurses:", err);
//     return res.status(500).json({
//       success: false,
//       error: "Internal Server Error"
//     });
//   }
// };

exports.getAvailableNurses = async (req, res) => {
  try {
    const { startDate, endDate, timeSlot } = req.query;
    if (!startDate || !endDate || !timeSlot) {
      req.flash("error", "Start date, end date, and time slot are required.");
      return res.redirect("/admin/allSubscriptions");
    }
    const start = new Date(startDate);
    const end = new Date(endDate);
    const allNurses = await Nurse.find({ isApproved: true });
    const bookings = await Booking.find({
      bookings: {
        $elemMatch: {
          date: { $gte: start, $lte: end },
          timeSlot: timeSlot,
          status: "booked"
        }
      }
    });
    const bookedNurseIds = new Set(bookings.map(b => b.nurseId.toString()));
    const availableNurses = allNurses.filter(
      n => !bookedNurseIds.has(n._id.toString())
    );
    if (availableNurses.length === 0) {
      req.flash("error", "No available nurses found for the selected date range and slot.");
      return res.redirect("/admin/allSubscriptions");
    }
    req.flash("success", "Available nurses fetched successfully!");
    return res.render("assignNurse", {
      nurses: availableNurses,
      startDate,
      endDate,
      timeSlot,
      success_msg: req.flash("success")
    });
  } catch (err) {
    console.error("Available nurse error:", err);
    req.flash("error", "Something went wrong while fetching available nurses.");
    return res.redirect("/admin/allSubscriptions");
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

//     // console.log("Nurses with bookings:", nurses);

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










