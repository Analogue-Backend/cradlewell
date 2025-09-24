const NurseModel = require("../../Models/NurseModel");
const SlotAssignment = require("../../Models/SlotAssignmentModel");

exports.getNurse = async (req, res) => {
  try {
    const nurse = await NurseModel.find({ isApproved: true }).sort({ createdAt: -1 });
    return res.render("allNurse", {
      nurse,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    req.flash("error", "Internal server error");
    return res.redirect("admin/dashboard");
  }
};


exports.viewNurseDetails = async (req, res) => {
  try {
    const nurseId = req.params.id;
    const nurse = await NurseModel.findById(nurseId);

    const assignments = await SlotAssignment.find({
      $or: [
        { "dates.primaryNurse": nurseId },
        { "dates.backupNurse": nurseId },
        { "dates.isPaused": true },
        { "dates.isNurseLeave": true },
        { "dates.isNurseCasualLeave": true },
      ],
    });

    const flatAssignments = [];

    for (const assignment of assignments) {
      const {
        userName = "N/A",
        babyName = "N/A",
        packageName = "N/A",
        timeSlot = "N/A",
        dates = [],
      } = assignment;

      for (const dateObj of dates) {
        const isNurseInvolved =
          (dateObj.primaryNurse?.toString() === nurseId) ||
          (dateObj.backupNurse?.toString() === nurseId) ||
          dateObj.isPaused === true ||
          dateObj.isNurseLeave === true;

        if (isNurseInvolved) {
          const dateObjDate = new Date(dateObj.date);
          const today = new Date();
          today.setHours(0, 0, 0, 0); // reset time to midnight
          const formattedDate = dateObjDate.toISOString().split("T")[0];

          // Default statuses
          let checkInStatus = "Pending";
          let checkOutStatus = "Pending";

          if (dateObjDate < today) {
            // Past dates
            checkInStatus = dateObj.isCheckInCompleted ? "Completed" : "Not Checked In";
            checkOutStatus = dateObj.isCheckoutCompleted ? "Completed" : "Not Checked Out";
          } else {
            // Today / future
            checkInStatus = dateObj.isCheckInCompleted ? "Completed" : "Pending";
            checkOutStatus = dateObj.isCheckoutCompleted ? "Completed" : "Pending";
          }

          flatAssignments.push({
            date: formattedDate,
            timeSlot: dateObj.timeSlot || timeSlot,
            userName,
            babyName,
            packageName,
            checkInStatus,
            checkOutStatus,
            checkInTime: dateObj.checkInTime || "-",
            checkInAddress: dateObj.checkInAddress || "-",
            checkOutTime: dateObj.checkOutTime || "-",
            checkOutAddress: dateObj.checkOutAddress || "-",
            primaryNurseName: dateObj.primaryNurseName || "-",
            backupNurseName: dateObj.backupNurseName || "No BackUp Nurse Assigned",
            isEarlyCheckIn: dateObj.isEarlyCheckIn || false,
            isLateCheckIn: dateObj.isLateCheckIn || false,
            selfie: dateObj.selfie || null,
            earlyCheckInReason: dateObj.earlyCheckInReason || "-",
            lateCheckInReason: dateObj.lateCheckInReason || "-",
            selfie2: dateObj.selfie2 || null,
            isEarlyCheckOut: dateObj.isEarlyCheckOut || false,
            isLateCheckOut: dateObj.isLateCheckOut || false,
            earlyCheckOutReason: dateObj.earlyCheckOutReason || "-",
            lateCheckOutReason: dateObj.lateCheckOutReason || "-",
            isPaused: dateObj.isPaused || false,
            isNurseLeave: dateObj.isNurseLeave || false,
            timeServed: dateObj.timeServed || "0",
          });
        }
      }
    }

    res.render("nurseDetails", {
      nurse,
      nurseName: nurse?.profile?.fullName || "Nurse",
      assignments: flatAssignments,
      jsonAssignments: JSON.stringify(flatAssignments), // for JS use
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    console.error("Error in viewNurseDetails:", error);
    res.status(500).send("Error loading nurse details");
  }
};




