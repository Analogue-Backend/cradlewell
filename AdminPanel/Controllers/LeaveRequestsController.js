const mongoose = require("mongoose");
const SlotAssignmentModel = require("../../Models/SlotAssignmentModel");
const NurseModel = require("../../Models/NurseModel");
const leaveRequest = require("../../Models/leaveRequest");
const Booking = require("../../Models/Booking");
const notificationModel = require("../../Models/notificationModel");
const { sendPushNotification } = require("../../middlewares/notification");



exports.getSickLeaveRequests = async (req, res) => {
  try {
    const leaveRequests = await leaveRequest.find({ type: "sick" })
      .populate("nurseId", "profile phoneNumber")
      .populate("userId", "profile fullName")
      .populate({
        path: "slotAssignmentId",
        populate: {
          path: "dates.primaryNurse",
          select: "profile.fullName"
        }
      })
      .sort({ createdAt: -1 });

    res.render("sickLeaveRequests", {
      title: "Sick Leave Requests",
      leaveRequests,
      success: req.flash("success"),
      error: req.flash("error")
    });
  } catch (error) {
    console.error("Error fetching sick leave requests:", error);
    req.flash("error", "Unable to fetch sick leave requests");
    res.redirect("/admin/dashboard");
  }
};

exports.getAvailableNursesForSickLeave = async (req, res) => {
  try {
    const { slotId, dateId } = req.params;

    const nurses = await NurseModel.find(
      { "profile.fullName": { $exists: true, $ne: "" } },
      "profile.fullName profile.email phoneNumber"
    ).lean();
    const sickLeaveNurses = await leaveRequest.find({
      type: "sick",
      status: { $in: ["pending", "approved"] } 
    }).distinct("nurseId");
    const sickLeaveNurseIds = sickLeaveNurses.map(id => id.toString());
    const bookings = await Booking.find()
      .populate("nurseId", "profile.fullName")
      .lean();
    const bookingMap = {};
    bookings.forEach(b => {
      if (b.nurseId && b.nurseId._id) {
        if (!bookingMap[b.nurseId._id]) bookingMap[b.nurseId._id] = [];
        if (Array.isArray(b.bookings)) {
          bookingMap[b.nurseId._id].push(...b.bookings);
        }
      }
    });

    const result = nurses
      .filter(nurse => !sickLeaveNurseIds.includes(nurse._id.toString()))
      .map(nurse => ({
        _id: nurse._id,
        profile: nurse.profile,
        email: nurse.profile.email,
        phoneNumber: nurse.phoneNumber,
        slots: bookingMap[nurse._id.toString()] || [],
        availability: bookingMap[nurse._id.toString()] ? "Assigned" : "Available"
      }));

    res.json(result);
  } catch (error) {
    console.error("Error fetching available nurses (sick leave):", error);
    res.status(500).json([]);
  }
};


exports.approveSickLeaveRequest = async (req, res) => {
  try {
    const { leaveRequestId } = req.params;
    const { newNurseId, newNurseName } = req.body;

    const leaveRequests = await leaveRequest.findById(leaveRequestId);
    if (!leaveRequests) {
      return res.status(404).json({ message: "Leave request not found" });
    }
     if (leaveRequests.status === "approved") {
      req.flash("error", "Replacement already done for this sick leave request");
      return res.redirect("/admin/sick-leave");
    }
    const slot = await SlotAssignmentModel.findById(leaveRequests.slotAssignmentId);
    if (!slot) {
      return res.status(404).json({ message: "Slot assignment not found" });
    }
    const dateEntry = slot.dates.id(leaveRequests.dateId);
    if (!dateEntry) {
      return res.status(404).json({ message: "Date not found" });
    }

    // Assign new nurse
    dateEntry.primaryNurse = newNurseId;
    dateEntry.primaryNurseName = newNurseName;
    dateEntry.isNurseLeave = true;
    dateEntry.isAnotherNurseAssigned = true;

    await slot.save();
    leaveRequests.status = "approved";
    leaveRequests.assignedNurse = newNurseId;
    await leaveRequests.save();

    const originalNurseId = leaveRequests.nurseId;
    const bookingDoc = await Booking.findOne({ nurseId: originalNurseId });
    if (bookingDoc) {
      const bookingEntry = bookingDoc.bookings.find(
        (b) =>
          b.date.toISOString().split("T")[0] ===
          dateEntry.date.toISOString().split("T")[0]
      );

      if (bookingEntry) {
        bookingEntry.status = "sick-leave";
      } else {
        bookingDoc.bookings.push({
          date: dateEntry.date,
          timeSlot: dateEntry.timeSlot,
          status: "sick-leave",
        });
      }

      await bookingDoc.save();
    }

    let newNurseBookingDoc = await Booking.findOne({ nurseId: newNurseId });
    if (!newNurseBookingDoc) {
      newNurseBookingDoc = new Booking({
        nurseId: newNurseId,
        bookings: [],
      });
    }

    const existingNewBooking = newNurseBookingDoc.bookings.find(
      (b) =>
        b.date.toISOString().split("T")[0] ===
        dateEntry.date.toISOString().split("T")[0]
    );

    if (existingNewBooking) {
      existingNewBooking.status = "booked";
      existingNewBooking.timeSlot = dateEntry.timeSlot;
    } else {
      newNurseBookingDoc.bookings.push({
        date: dateEntry.date,
        timeSlot: dateEntry.timeSlot,
        status: "booked",
      });
    }

    await newNurseBookingDoc.save();
    // 1. Notify USER
    if (leaveRequests.userId?.fcmToken && leaveRequests.userId?.fcmTokenType) {
      const title = "👩‍⚕️ Nurse Replacement Assigned";
      const body = `Your original nurse is on sick leave. ${newNurseName} will attend your slot on 📅 ${dateEntry.date.toDateString()} at ⏰ ${dateEntry.timeSlot}.`;

      const response = await sendPushNotification(
        leaveRequests.userId._id,
        leaveRequests.userId.fcmToken,
        leaveRequests.userId.fcmTokenType,
        title,
        body,
        { type: "replacementAssigned", role: "user", slotId: slot._id }
      );

      await notificationModel.create({
        title,
        body,
        recipients: [
          {
            userId: leaveRequests.userId._id,
            fcmToken: leaveRequests.userId.fcmToken,
            fcmTokenType: leaveRequests.userId.fcmTokenType,
            responseId: response.responseId || null,
            read: false,
          },
        ],
        status: response.success ? "sent" : "failed",
        type: "replacementAssigned",
      });
    }

    // 2. Notify NEW NURSE
    const newNurse = await NurseModel.findById(newNurseId);
    if (newNurse?.fcmToken && newNurse?.fcmTokenType) {
      const title = "📅 New Slot Assigned";
      const body = `You have been assigned a new slot on 📅 ${dateEntry.date.toDateString()} at ⏰ ${dateEntry.timeSlot}.`;

      const response = await sendPushNotification(
        newNurse._id,
        newNurse.fcmToken,
        newNurse.fcmTokenType,
        title,
        body,
        { type: "newSlotAssigned", role: "nurse", slotId: slot._id }
      );

      await notificationModel.create({
        title,
        body,
        recipients: [
          {
            userId: newNurse._id,
            fcmToken: newNurse.fcmToken,
            fcmTokenType: newNurse.fcmTokenType,
            responseId: response.responseId || null,
            read: false,
          },
        ],
        status: response.success ? "sent" : "failed",
        type: "newSlotAssigned",
      });
    }

    // 3. Notify OLD NURSE
    const oldNurse = await NurseModel.findById(originalNurseId);
    if (oldNurse?.fcmToken && oldNurse?.fcmTokenType) {
      const title = "✅ Sick Leave Approved";
      const body = `Your sick leave for 📅 ${dateEntry.date.toDateString()} at ⏰ ${dateEntry.timeSlot} has been approved.`;

      const response = await sendPushNotification(
        oldNurse._id,
        oldNurse.fcmToken,
        oldNurse.fcmTokenType,
        title,
        body,
        { type: "sickLeaveApproved", role: "nurse", slotId: slot._id }
      );

      await notificationModel.create({
        title,
        body,
        recipients: [
          {
            userId: oldNurse._id,
            fcmToken: oldNurse.fcmToken,
            fcmTokenType: oldNurse.fcmTokenType,
            responseId: response.responseId || null,
            read: false,
          },
        ],
        status: response.success ? "sent" : "failed",
        type: "sickLeaveApproved",
      });
    }

    req.flash("success", "Sick leave approved, replacement nurse booked successfully");
    res.redirect("/admin/sick-leave");
  } catch (error) {
    console.error("Error approving sick leave:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};


exports.deleteSickLeaveRequest = async (req, res) => {
  try {
    const { sickLeaveRequestId } = req.params;
    if (!sickLeaveRequestId || !mongoose.Types.ObjectId.isValid(sickLeaveRequestId)) {
      req.flash("error", "Invalid leave request ID.");
      return res.redirect("/admin/sick-leave");
    }

    const deletedLeaveRequest = await leaveRequest.findByIdAndDelete(sickLeaveRequestId);
    if (!deletedLeaveRequest) {
      req.flash("error", "Leave request not found.");
      return res.redirect("/admin/sick-leave");
    }

    req.flash("success", "Sick leave request deleted successfully.");
    return res.redirect("/admin/sick-leave");
  } catch (error) {
    console.error("Error deleting sick leave request:", error);
    req.flash("error", "Failed to delete sick leave request.");
    return res.redirect("/admin/sick-leave");
  }
};




exports.getCasualLeaveRequests = async (req, res) => {
  try {
    const leaveRequests = await leaveRequest.find({ type: "casual" })
      .populate("nurseId", "profile phoneNumber")
      .populate("userId", "profile fullName")
      .populate({
        path: "slotAssignmentId",
        populate: {
          path: "dates.primaryNurse",
          select: "profile.fullName"
        }
      })
      .sort({ createdAt: -1 });

    res.render("leaveRequests", {
      leaveRequests,
      success: req.flash("success"),
      error: req.flash("error")
    });
  } catch (error) {
    console.error("Error fetching leave requests:", error);
    req.flash("error", "Failed to fetch leave requests.");
    return res.redirect("/admin/dashboard");
  }
};

exports.getAvailableNursesForCasualLeave = async (req, res) => {
  try {
    const { slotId, dateId } = req.params;

    // Ensure dateId is a number (timestamp in ms) or parseable string
    let targetDate = new Date(dateId);
    if (isNaN(targetDate.valueOf())) {
      // If invalid, try parsing as number (milliseconds)
      const timestamp = parseInt(dateId);
      if (!isNaN(timestamp)) {
        targetDate = new Date(timestamp);
      } else {
        return res.status(400).json({ message: "Invalid date provided" });
      }
    }

    // Start and end of the day to match any booking on that date
    const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

    // Step 1: Get nurseIds who are already booked on that date
    const bookedNurses = await Booking.find({
      "bookings.date": { $gte: startOfDay, $lte: endOfDay }
    }).distinct("nurseId");

    // Step 2: Fetch only nurses not in bookedNurses
    const availableNurses = await NurseModel.find(
      {
        "profile.fullName": { $exists: true, $ne: "" },
        _id: { $nin: bookedNurses } // exclude already booked nurses
      },
      "profile.fullName profile.email phoneNumber"
    ).lean();

    res.json(availableNurses);
  } catch (error) {
    console.error("Error fetching available nurses (casual leave):", error);
    res.status(500).json([]);
  }
};




// exports.approveLeaveRequest = async (req, res) => {
//   try {
//     const { leaveRequestId } = req.params;
//     const { newNurseId, newNurseName } = req.body;

//     // console.log("leaveRequestId", leaveRequestId);
//     // console.log("newNurseId", newNurseId);
//     // console.log("newNurseName", newNurseName);

//     // fetch leave request
//     const leaveRequests = await leaveRequest.findById(leaveRequestId);
//     if (!leaveRequests) {
//       return res.status(404).json({ message: "Leave request not found" });
//     }
//     // console.log("leaveRequests", leaveRequests);

//     // fetch slot assignment
//     const slot = await SlotAssignmentModel.findById(leaveRequests.slotAssignmentId);
//     if (!slot) {
//       return res.status(404).json({ message: "Slot assignment not found" });
//     }
//     // console.log("slot", slot);

//     // find the correct date entry
//     const dateEntry = slot.dates.id(leaveRequests.dateId);
//     if (!dateEntry) {
//       return res.status(404).json({ message: "Date not found" });
//     }
//     // console.log("dateEntry", dateEntry);

//     // normalize date (set to midnight UTC)
//     const normalizedDate = new Date(dateEntry.date);
//     normalizedDate.setUTCHours(0, 0, 0, 0);

//     // Assign new nurse
//     dateEntry.primaryNurse = newNurseId;
//     dateEntry.primaryNurseName = newNurseName;
//     dateEntry.isNurseCasualLeave = true;
//     dateEntry.isAnotherNurseAssigned = true;

//     await slot.save();

//     // Update leave request
//     leaveRequests.status = "approved";
//     leaveRequests.assignedNurse = newNurseId;
//     await leaveRequests.save();

//     // Update booking for original nurse
//     const originalNurseId = leaveRequests.nurseId;
//     const bookingDoc = await Booking.findOne({ nurseId: originalNurseId });

//     if (bookingDoc) {
//       const bookingEntry = bookingDoc.bookings.find(
//         (b) =>
//           new Date(b.date).setUTCHours(0, 0, 0, 0) ===
//           normalizedDate.getTime()
//       );

//       if (bookingEntry) {
//         bookingEntry.status = "casual-leave";
//       } else {
//         bookingDoc.bookings.push({
//           date: normalizedDate,
//           timeSlot: dateEntry.timeSlot,
//           status: "casual-leave",
//         });
//       }
//       // console.log("bookingDoc", bookingDoc);

//       await bookingDoc.save();
//     }

//     // creating new booking for new nurse 
//     let newNurseBookingDoc = await Booking.findOne({ nurseId: newNurseId });

//     if (!newNurseBookingDoc) {
//       // If no booking doc exists, create one
//       newNurseBookingDoc = new Booking({
//         nurseId: newNurseId,
//         bookings: [],
//       });
//     }

//     const existingNewBooking = newNurseBookingDoc.bookings.find(
//       (b) =>
//         new Date(b.date).setUTCHours(0, 0, 0, 0) ===
//         normalizedDate.getTime()
//     );

//     if (existingNewBooking) {
//       existingNewBooking.status = "booked";
//       existingNewBooking.timeSlot = dateEntry.timeSlot; 
//     } else {
//       newNurseBookingDoc.bookings.push({
//         date: normalizedDate,
//         timeSlot: dateEntry.timeSlot,
//         status: "booked",
//       });
//     }

//     await newNurseBookingDoc.save();

//     req.flash("success", "Leave approved, replacement nurse booked successfully");
//     res.redirect("/admin/leaveRequests");

//   } catch (error) {
//     console.error("Error approving leave:", error);
//     res.status(500).json({ message: "Internal server error" });
//   }
// };




exports.approveLeaveRequest = async (req, res) => {
  try {
    const { leaveRequestId } = req.params;
    const { newNurseId, newNurseName } = req.body;

    // fetch leave request
    const leaveRequests = await leaveRequest
      .findById(leaveRequestId)
      .populate("userId"); // populate user info
    if (!leaveRequests) {
      return res.status(404).json({ message: "Leave request not found" });
    }

    // fetch slot assignment
    const slot = await SlotAssignmentModel.findById(leaveRequests.slotAssignmentId);
    if (!slot) {
      return res.status(404).json({ message: "Slot assignment not found" });
    }

    // find the correct date entry
    const dateEntry = slot.dates.id(leaveRequests.dateId);
    if (!dateEntry) {
      return res.status(404).json({ message: "Date not found" });
    }

    // normalize date (set to midnight UTC)
    const normalizedDate = new Date(dateEntry.date);
    normalizedDate.setUTCHours(0, 0, 0, 0);

    // Assign new nurse
    dateEntry.primaryNurse = newNurseId;
    dateEntry.primaryNurseName = newNurseName;
    dateEntry.isNurseCasualLeave = true;
    dateEntry.isAnotherNurseAssigned = true;

    await slot.save();

    // Update leave request
    leaveRequests.status = "approved";
    leaveRequests.assignedNurse = newNurseId;
    await leaveRequests.save();

    // Update booking for original nurse
    const originalNurseId = leaveRequests.nurseId;
    const bookingDoc = await Booking.findOne({ nurseId: originalNurseId });

    if (bookingDoc) {
      const bookingEntry = bookingDoc.bookings.find(
        (b) =>
          new Date(b.date).setUTCHours(0, 0, 0, 0) ===
          normalizedDate.getTime()
      );

      if (bookingEntry) {
        bookingEntry.status = "casual-leave";
      } else {
        bookingDoc.bookings.push({
          date: normalizedDate,
          timeSlot: dateEntry.timeSlot,
          status: "casual-leave",
        });
      }

      await bookingDoc.save();
    }

    // creating new booking for new nurse 
    let newNurseBookingDoc = await Booking.findOne({ nurseId: newNurseId });

    if (!newNurseBookingDoc) {
      newNurseBookingDoc = new Booking({
        nurseId: newNurseId,
        bookings: [],
      });
    }

    const existingNewBooking = newNurseBookingDoc.bookings.find(
      (b) =>
        new Date(b.date).setUTCHours(0, 0, 0, 0) ===
        normalizedDate.getTime()
    );

    if (existingNewBooking) {
      existingNewBooking.status = "booked";
      existingNewBooking.timeSlot = dateEntry.timeSlot;
    } else {
      newNurseBookingDoc.bookings.push({
        date: normalizedDate,
        timeSlot: dateEntry.timeSlot,
        status: "booked",
      });
    }

    await newNurseBookingDoc.save();


    const notifications = [];

    // 1. Notify USER
    if (leaveRequests.userId?.fcmToken && leaveRequests.userId?.fcmTokenType) {
      const title = "👩‍⚕️ Nurse Replacement Assigned";
      const body = `Your nurse is on casual leave. ${newNurseName} will attend your slot on 📅 ${normalizedDate.toDateString()} at ⏰ ${dateEntry.timeSlot}.`;

      notifications.push(
        (async () => {
          const response = await sendPushNotification(
            leaveRequests.userId._id,
            leaveRequests.userId.fcmToken,
            leaveRequests.userId.fcmTokenType,
            title,
            body,
            { type: "replacementAssigned", role: "user", slotId: slot._id }
          );

          await notificationModel.create({
            title,
            body,
            recipients: [
              {
                userId: leaveRequests.userId._id,
                fcmToken: leaveRequests.userId.fcmToken,
                fcmTokenType: leaveRequests.userId.fcmTokenType,
                responseId: response.responseId || null,
                read: false,
              },
            ],
            status: response.success ? "sent" : "failed",
            type: "replacementAssigned",
          });
        })()
      );
    }

    // 2. Notify NEW NURSE
    const newNurse = await NurseModel.findById(newNurseId);
    if (newNurse?.fcmToken && newNurse?.fcmTokenType) {
      const title = "📅 New Slot Assigned";
      const body = `You have been assigned a new slot on 📅 ${normalizedDate.toDateString()} at ⏰ ${dateEntry.timeSlot}.`;

      notifications.push(
        (async () => {
          const response = await sendPushNotification(
            newNurse._id,
            newNurse.fcmToken,
            newNurse.fcmTokenType,
            title,
            body,
            { type: "newSlotAssigned", role: "nurse", slotId: slot._id }
          );

          await notificationModel.create({
            title,
            body,
            recipients: [
              {
                userId: newNurse._id,
                fcmToken: newNurse.fcmToken,
                fcmTokenType: newNurse.fcmTokenType,
                responseId: response.responseId || null,
                read: false,
              },
            ],
            status: response.success ? "sent" : "failed",
            type: "newSlotAssigned",
          });
        })()
      );
    }

    // 3. Notify OLD NURSE
    const oldNurse = await NurseModel.findById(originalNurseId);
    if (oldNurse?.fcmToken && oldNurse?.fcmTokenType) {
      const title = "✅ Casual Leave Approved";
      const body = `Your casual leave for 📅 ${normalizedDate.toDateString()} at ⏰ ${dateEntry.timeSlot} has been approved.`;

      notifications.push(
        (async () => {
          const response = await sendPushNotification(
            oldNurse._id,
            oldNurse.fcmToken,
            oldNurse.fcmTokenType,
            title,
            body,
            { type: "casualLeaveApproved", role: "nurse", slotId: slot._id }
          );

          await notificationModel.create({
            title,
            body,
            recipients: [
              {
                userId: oldNurse._id,
                fcmToken: oldNurse.fcmToken,
                fcmTokenType: oldNurse.fcmTokenType,
                responseId: response.responseId || null,
                read: false,
              },
            ],
            status: response.success ? "sent" : "failed",
            type: "casualLeaveApproved",
          });
        })()
      );
    }

    // Run all notifications in parallel
    await Promise.all(notifications);

    req.flash("success", "Leave approved, replacement nurse booked and notifications sent");

    // res.status(200).json({ 
    //   success: true, 
    //   message: "Nurse assigned successfully", // flash message text
    //   newNurseName: newNurseName 
    // });
    res.redirect("/admin/leaveRequests");

  } catch (error) {
    console.error("Error approving leave:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
exports.rejectCasualLeaveRequest = async (req, res) => {
  try {
    const { casualLeaveRequestId } = req.params;
    const { reasonForRejection } = req.body;
    if (!casualLeaveRequestId || !mongoose.Types.ObjectId.isValid(casualLeaveRequestId)) {
      req.flash("error", "Invalid leave request ID.");
      return res.redirect("/admin/leaveRequests");
    }
    if (!reasonForRejection || reasonForRejection.trim() === "") {
      req.flash("error", "Please provide a reason for rejection.");
      return res.redirect("/admin/leaveRequests");
    }
    const leaveRequestData = await leaveRequest.findById(casualLeaveRequestId).populate("nurseId");
    if (!leaveRequestData) {
      req.flash("error", "Leave request not found.");
      return res.redirect("/admin/leaveRequests");
    }
    leaveRequestData.status = "rejected";
    leaveRequestData.rejectionReason = reasonForRejection;
    leaveRequestData.rejectedAt = new Date();
    await leaveRequestData.save();
    const nurse = leaveRequestData.nurseId;
    if (nurse?.fcmToken && nurse?.fcmTokenType) {
      const title = "Casual Leave Request Rejected";
      const body = `Hello ${nurse.profile?.fullName || "Nurse"}, your Casual Leave request has been rejected. Reason: "${reasonForRejection}"`;

      const response = await sendPushNotification(
        nurse._id,
        nurse.fcmToken,
        nurse.fcmTokenType,
        title,
        body,
        { type: "leaveRequestRejected", role: "nurse" }
      );
      await notificationModel.create({
        title,
        body,
        recipients: [
          {
            userId: nurse._id,
            fcmToken: nurse.fcmToken,
            fcmTokenType: nurse.fcmTokenType,
            responseId: response.responseId || null,
            read: false,
          },
        ],
        status: response.success ? "sent" : "failed",
        type: "leaveRequestRejected",
        notified: response.success,
      });
    }
    req.flash("success", "Leave request rejected successfully and nurse notified.");
    return res.redirect("/admin/leaveRequests");
  } catch (error) {
    console.error("Error rejecting leave request:", error);
    req.flash("error", "Failed to reject leave request.");
    return res.redirect("/admin/leaveRequests");
  }
};







