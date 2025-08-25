const mongoose = require("mongoose");
const SlotAssignmentModel = require("../../Models/SlotAssignmentModel");
const NurseModel = require("../../Models/NurseModel");
const leaveRequest = require("../../Models/leaveRequest");
const Booking = require("../../Models/Booking");



exports.getSickLeaveRequests = async (req, res) => {
  try {
    const results = await SlotAssignmentModel.find({
      "dates.isNurseLeave": true
    })
      .populate("userId", "profile phoneNumber")
      .populate({
        path: "dates.primaryNurse",
        select: "profile.fullName"
      })
      .lean();

    const nurses = await NurseModel.find({}, "profile.fullName").lean();

    const leaveRequests = [];
    results.forEach(slot => {
      slot.dates.forEach(dateObj => {
        if (dateObj.isNurseLeave) {
          leaveRequests.push({
            slotAssignmentId: slot._id,
            dateObjId: dateObj._id,
            userName: slot.userId?.profile?.fullName || "N/A",
            nurseName: dateObj.primaryNurse?.profile?.fullName || dateObj.primaryNurseName || "N/A",
            babyName: slot.babyName,
            packageName: slot.packageName,
            phoneNumber: slot.userId?.phoneNumber || "-",
            date: new Date(dateObj.date).toLocaleDateString("en-IN"),
            timeSlot: dateObj.timeSlot,
            reason: dateObj.lateCheckInReason || "-",
            isAnotherNurseAssigned: dateObj.isAnotherNurseAssigned || false
          });
        }
      });
    });
    res.render("sickLeaveRequests", {
      title: "Sick Leave Requests",
      nurses,
      leaveRequests,
      success: req.flash('success'),
      error: req.flash('error')
    });

  } catch (error) {
    console.error("Error fetching sick leave:", error);
    req.flash("error", "Unable to fetch sick leave requests");
    res.redirect("/admin/dashboard");
  }
};

exports.assignReplacementNurse = async (req, res) => {
  try {
    const { nurseId, dateId } = req.body;
    const { slotAssignmentId } = req.params;

    const slot = await SlotAssignmentModel.findById(slotAssignmentId);
    console.log("Slot:", slot);
    console.log("Date ID:", dateId);
    console.log("Nurse ID:", nurseId);
    console.log("slotAssignmentId:", slotAssignmentId);

    if (!slot) {
      req.flash("error", "Slot not found");
      return res.redirect("/admin/sick-leave");
    }
    const dateEntry = slot.dates.id(dateId);

    if (!dateEntry || !dateEntry.isNurseLeave) {
      req.flash("error", "No sick leave date found for this slot");
      return res.redirect("/admin/sick-leave");
    }

    const nurse = await NurseModel.findById(nurseId);

    if (!nurse) {
      req.flash("error", "Nurse not found");
      return res.redirect("/admin/sick-leave");
    }

    dateEntry.primaryNurse = nurse._id;
    dateEntry.primaryNurseName = nurse.profile?.fullName || "N/A";
    dateEntry.isAnotherNurseAssigned = true;

    await slot.save();

    req.flash("success", "Replacement nurse assigned successfully");
    res.redirect("/admin/sick-leave");

  } catch (error) {
    console.error("Error assigning replacement nurse:", error);
    req.flash("error", "Failed to assign replacement nurse");
    res.redirect("/admin/sick-leave");
  }
};



exports.getCasualLeaveRequests = async (req, res) => {
  try {
    const leaveRequests = await leaveRequest.find()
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

    // Only fetch nurses that have profile.fullName (non-empty)
    const nurses = await NurseModel.find(
      { "profile.fullName": { $exists: true, $ne: "" } },
      "profile.fullName profile.email phoneNumber"
    ).lean();

    const bookings = await Booking.find().populate("nurseId", "profile.fullName").lean();

    const bookingMap = {};
    bookings.forEach(b => {
      if (!bookingMap[b.nurseId._id]) bookingMap[b.nurseId._id] = [];
      bookingMap[b.nurseId._id].push(...b.bookings);
    });

    const result = nurses.map(nurse => ({
      _id: nurse._id,
      profile: nurse.profile,
      email: nurse.profile.email,
      phoneNumber: nurse.phoneNumber,
      slots: bookingMap[nurse._id] || [],
      availability: bookingMap[nurse._id] ? "Assigned" : "Available"
    }));

    res.json(result);
  } catch (error) {
    console.error("Error fetching available nurses:", error);
    res.status(500).json([]);
  }
};

exports.assignCasualLeaveReplacementNurse = async (req, res) => {
  try {
    const { nurseId, dateId } = req.body;
    const { slotAssignmentId } = req.params;

    if (!slotAssignmentId || typeof slotAssignmentId !== "string") {
      req.flash("error", "Invalid slot assignment ID");
      return res.redirect("/admin/leaveRequests");
    }

    const slot = await SlotAssignmentModel.findById(slotAssignmentId);
    if (!slot) {
      req.flash("error", "Slot not found");
      return res.redirect("/admin/leaveRequests");
    }

    const dateEntry = slot.dates.id(dateId);
    if (!dateEntry) {
      req.flash("error", "Date entry not found");
      return res.redirect("/admin/leaveRequests");
    }

    // ✅ Store original nurseId before replacement
    const originalNurseId = dateEntry.primaryNurse;

    let originalNurseName = "Unknown Nurse";
    if (originalNurseId) {
      const originalNurse = await NurseModel.findById(originalNurseId);
      if (originalNurse) {
        originalNurseName = originalNurse.profile?.fullName || "N/A";
      }
    }

    console.log("originalNurseId:", originalNurseId);
    console.log("originalNurseName:", originalNurseName);


    const replacementNurse = await NurseModel.findById(nurseId);
    if (!replacementNurse) {
      req.flash("error", "Replacement Nurse not found");
      return res.redirect("/admin/leaveRequests");
    }

    // ✅ Mark leave for original nurse + assign replacement
    dateEntry.primaryNurse = replacementNurse._id;
    dateEntry.primaryNurseName = replacementNurse.profile?.fullName || "N/A";
    dateEntry.isNurseCasualLeave = true;
    dateEntry.isAnotherNurseAssigned = true;

    // ✅ Update LeaveRequest of original nurse
    await leaveRequest.findOneAndUpdate(
      { nurseId: originalNurseId, status: "pending" },
      { $set: { status: "approved" } },
      { new: true }
    );
    console.log("leaveRequest", leaveRequest)

    // ✅ Update Booking of original nurse
    const bookingDoc = await Booking.findOne({ nurseId: originalNurseId });
    if (bookingDoc) {
      const bookingEntry = bookingDoc.bookings.find(
        (b) =>
          b.date.toISOString().split("T")[0] ===
          dateEntry.date.toISOString().split("T")[0]
      );

      if (bookingEntry) {
        bookingEntry.status = "casual-leave";
      } else {
        bookingDoc.bookings.push({
          date: dateEntry.date,
          timeSlot: dateEntry.timeSlot,
          status: "casual-leave",
        });
      }

      await bookingDoc.save();
    }

    await slot.save();

    req.flash(
      "success",
      "Replacement nurse assigned and original nurse leave marked successfully"
    );
    res.redirect("/admin/leaveRequests");
  } catch (error) {
    console.error("Error assigning replacement nurse:", error);
    req.flash("error", "Failed to assign replacement nurse");
    res.redirect("/admin/leaveRequests");
  }
};



exports.deleteCasualLeaveRequests = async (req, res) => {
  try {
    const { casualLeaveRequestId } = req.params;
    if (!casualLeaveRequestId || !mongoose.Types.ObjectId.isValid(casualLeaveRequestId)) {
      req.flash("error", "Invalid leave request ID.");
      return res.redirect("/admin/leaveRequests");
    }
    const deletedLeaveRequest = await leaveRequest.findByIdAndDelete(casualLeaveRequestId);

    if (!deletedLeaveRequest) {
      req.flash("error", "Leave request not found.");
      return res.redirect("/admin/leaveRequests");
    }

    req.flash("success", "Casual leave request deleted successfully.");
    return res.redirect("/admin/leaveRequests");

  } catch (error) {
    console.error("Error deleting leave request:", error);
    req.flash("error", "Failed to delete leave request.");
    return res.redirect("/admin/leaveRequests");
  }
};



