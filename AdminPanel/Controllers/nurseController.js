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
    let timeServed = "0";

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
          const formattedDate = new Date(dateObj.date).toISOString().split("T")[0];

          flatAssignments.push({
            date: formattedDate,
            timeSlot: dateObj.timeSlot || timeSlot,
            userName,
            babyName,
            packageName,

            isCheckInCompleted: dateObj.isCheckInCompleted || false,
            checkInTime: dateObj.checkInTime || "-",
            checkInAddress:dateObj.checkInAddress,
            isCheckoutCompleted: dateObj.isCheckoutCompleted || false,
            checkOutTime: dateObj.checkOutTime || "-",
            checkOutAddress:dateObj.checkOutAddress,
            primaryNurseName: dateObj.primaryNurseName || "-",
            backupNurseName: dateObj.backupNurseName || "No BackUp Nurse Assigned",
            isEarlyCheckIn: dateObj.isEarlyCheckIn || false,
            isLateCheckIn: dateObj.isLateCheckIn || false,
            selfie: dateObj.selfie ||null,
            earlyCheckInReason: dateObj.earlyCheckInReason || "-",
            lateCheckInReason: dateObj.lateCheckInReason || "-",
            selfie2: dateObj.selfie2 || null,
            isEarlyCheckOut: dateObj.isEarlyCheckOut || false,
            isLateCheckOut: dateObj.isLateCheckOut || false,
            earlyCheckOutReason: dateObj.earlyCheckOutReason || "-",
            lateCheckOutReason: dateObj.lateCheckOutReason || "-",
            isPaused: dateObj.isPaused,
            isNurseLeave: dateObj.isNurseLeave,
            timeServed: dateObj.timeServed,
          });
        }
      }
    }

    // console.log("Flat Assignments:", flatAssignments);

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






