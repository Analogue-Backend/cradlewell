const NurseModel = require("../../Models/NurseModel");
const SlotAssignment = require("../../Models/SlotAssignmentModel");

exports.getNurse = async (req, res) => {
  try {
    const nurse = await NurseModel.find();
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
          (dateObj.backupNurse?.toString() === nurseId);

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
            isCheckoutCompleted: dateObj.isCheckoutCompleted || false,
            checkOutTime: dateObj.checkOutTime || "-",
           
            primaryNurseName: dateObj.primaryNurseName || "-",
            backupNurseName: dateObj.backupNurseName || "-",

            // ✅ NEWLY ADDED REASONS
            isEarlyCheckIn: dateObj.isEarlyCheckIn || false,
            isLateCheckIn: dateObj.isLateCheckIn || false,
            earlyCheckInReason: dateObj.earlyCheckInReason || "-",
            lateCheckInReason: dateObj.lateCheckInReason || "-",

            isEarlyCheckOut: dateObj.isEarlyCheckOut || false,
            isLateCheckOut: dateObj.isLateCheckOut || false,
            earlyCheckOutReason: dateObj.earlyCheckOutReason || "-",
            lateCheckOutReason: dateObj.lateCheckOutReason || "-",
          });
        }
      }
    }

    console.log("Flat Assignments:", flatAssignments);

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






