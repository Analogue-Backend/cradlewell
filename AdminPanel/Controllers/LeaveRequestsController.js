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

exports.approveLeaveRequest = async (req, res) => {
  try {
    const { leaveRequestId } = req.params;
    const { newNurseId, newNurseName } = req.body;

    console.log("leaveRequestId", leaveRequestId);
    console.log("newNurseId", newNurseId);
    console.log("newNurseName", newNurseName);

    // fetch leave request
    const leaveRequests = await leaveRequest.findById(leaveRequestId);
    if (!leaveRequests) {
      return res.status(404).json({ message: "Leave request not found" });
    }
    console.log("leaveRequests", leaveRequests);

    // fetch slot assignment
    const slot = await SlotAssignmentModel.findById(leaveRequests.slotAssignmentId);
    if (!slot) {
      return res.status(404).json({ message: "Slot assignment not found" });
    }
    console.log("slot", slot);

    // find the correct date entry
    const dateEntry = slot.dates.id(leaveRequests.dateId);
    if (!dateEntry) {
      return res.status(404).json({ message: "Date not found" });
    }
    console.log("dateEntry", dateEntry);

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

  //creating new booking for new nurse 
    let newNurseBookingDoc = await Booking.findOne({ nurseId: newNurseId });

    if (!newNurseBookingDoc) {
      // If no booking doc exists, create one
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

    await newNurseBookingDoc.save()
    res.flash( "success", "Leave approved, replacement nurse booked successfully" );
    res.redirect("/admin/leaveRequests")
  } catch (error) {
    console.error("Error approving leave:", error);
    res.status(500).json({ message: "Internal server error" });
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



