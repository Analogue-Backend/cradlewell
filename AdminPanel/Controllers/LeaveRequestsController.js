const SlotAssignmentModel = require("../../Models/SlotAssignmentModel");

exports.getSickLeaveRequests = async (req, res) => {
  try {
    const results = await SlotAssignmentModel.find({
      "dates.isNurseLeave": true
    })
      .populate("userId", "profile phoneNumber")
      .populate({
        path: "dates.primaryNurse",
        select: "fullName"
      })
      .lean();

    const leaveRequests = [];

    results.forEach(slot => {
      slot.dates.forEach(dateObj => {
        if (dateObj.isNurseLeave) {
          leaveRequests.push({
            slotAssignmentId: slot._id,
            userName: slot.userId?.profile?.fullName || "N/A",
            nurseName: dateObj.primaryNurse?.fullName || "N/A",
            babyName: slot.babyName,
            packageName: slot.packageName,
            phoneNumber: slot.userId?.phoneNumber || "-",
            date: new Date(dateObj.date).toLocaleDateString("en-IN"),
            timeSlot: dateObj.timeSlot,
            reason: dateObj.lateCheckInReason || "-",
          });
        }
      });
    });

    req.flash("success", `${leaveRequests.length} sick leave request(s) found.`);
    res.render("sickLeaveRequests", {
      title: "Sick Leave Requests",
      leaveRequests,
      successMessage: req.flash("success"),
      errorMessage: req.flash("error"),
    });
  } catch (error) {
    console.error("Error fetching sick leave:", error);
    req.flash("error", "Unable to fetch sick leave requests.");
    res.redirect("/admin/dashboard");
  }
};
