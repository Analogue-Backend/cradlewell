const SlotAssignmentModel = require("../../Models/SlotAssignmentModel");
const NurseModel = require("../../Models/NurseModel");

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
        console.log("Leave Requests:", leaveRequests);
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




