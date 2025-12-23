const Nurse = require("../../Models/NurseModel");
const NurseGeneralLeave = require("../../Models/NurseGeneralLeave");
const adminNotificationModel = require("../../Models/adminNotificationModel");

exports.applyGeneralLeave = async (req, res) => {
  try {
    const nurseId = req.nurseId;
    const { fromDate, toDate, type, reason } = req.body;

    if (!fromDate || !toDate || !type) {
      return res.status(400).json({
        message: "Missing required fields"
      });
    }

    const nurse = await Nurse.findById(nurseId);
    if (!nurse || !nurse.isApproved) {
      return res.status(403).json({
        message: "Nurse not approved"
      });
    }

    const from = new Date(fromDate);
    const to = new Date(toDate);

    // -------------------- OVERLAPPING LEAVE CHECK (SICK + CASUAL) --------------------
    const existingLeave = await NurseGeneralLeave.findOne({
      nurseId,
      status: { $in: ["pending", "approved"] },
      fromDate: { $lte: to },
      toDate: { $gte: from }
    });

    if (existingLeave) {
      return res.status(409).json({
        message: `A ${existingLeave.type} leave is already applied for the selected date range`
      });
    }

    // -------------------- CREATE LEAVE --------------------
    await NurseGeneralLeave.create({
      nurseId,
      fromDate: from,
      toDate: to,
      type,
      reason
    });

    // -------------------- ADMIN NOTIFICATION --------------------
    await adminNotificationModel.create({
      userId: nurseId,
      title: "Nurse Leave Request",
      description: `${nurse.profile.fullName} requested ${type} leave`,
      type: "generalLeave"
    });

    return res.status(200).json({
      message: "Leave request submitted successfully"
    });

  } catch (err) {
    console.error("General leave error:", err);
    return res.status(500).json({
      message: "Internal server error"
    });
  }
};


exports.getMyGeneralLeaves = async (req, res) => {
  try {
    const nurseId = req.nurseId;

    const leaves = await NurseGeneralLeave.find({ nurseId })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: leaves.length,
      data: leaves
    });

  } catch (err) {
    console.error("Get nurse leaves error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};
