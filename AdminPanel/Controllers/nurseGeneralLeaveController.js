const NurseGeneralLeave = require("../../Models/NurseGeneralLeave");
const Nurse = require("../../Models/NurseModel");

exports.getAllGeneralLeaves = async (req, res) => {
  try {
    const leaves = await NurseGeneralLeave.find()
      .populate("nurseId", "profile.fullName phoneNumber status")
      .sort({ createdAt: -1 });

    res.render("nurseGeneralLeaves", {
      leaves
    });

  } catch (err) {
    console.error(err);
    res.redirect("/admin/dashboard");
  }
};


exports.approveGeneralLeave = async (req, res) => {
  try {
    const { leaveId } = req.params;

    const leave = await NurseGeneralLeave.findById(leaveId);
    if (!leave) {
      req.flash("error", "Leave request not found");
      return res.redirect("back");
    }

    leave.status = "approved";
    await leave.save();

    // Optional: make nurse inactive
    await Nurse.findByIdAndUpdate(leave.nurseId, {
      status: "Inactive"
    });

    req.flash("success", "Leave approved successfully");
    res.redirect("/admin/nurse-general-leaves");

  } catch (err) {
    console.error(err);
    req.flash("error", "Failed to approve leave");
    res.redirect("back");
  }
};


exports.rejectGeneralLeave = async (req, res) => {
  try {
    const { leaveId } = req.params;
    const { rejectionReason } = req.body;

    const leave = await NurseGeneralLeave.findById(leaveId);
    if (!leave) {
      req.flash("error", "Leave request not found");
      return res.redirect("back");
    }

    leave.status = "rejected";
    leave.rejectionReason = rejectionReason;
    await leave.save();

    req.flash("success", "Leave rejected");
    res.redirect("/admin/nurse-general-leaves");

  } catch (err) {
    console.error(err);
    req.flash("error", "Failed to reject leave");
    res.redirect("back");
  }
};
