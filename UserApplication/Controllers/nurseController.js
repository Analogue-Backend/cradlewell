const UserModel = require("../../Models/UserModel");
const SlotBooking = require("../../Models/SlotAssignmentModel");

exports.getAllUserSlots = async (req, res) => {
  try {
    const userId = req.userId;

    // Step 1: Verify user
    const user = await UserModel.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Step 2: Fetch all slot assignments for this user
    const slots = await SlotBooking.find({ userId })
      .populate("primaryNurse", "name experience") // only fetch nurse name and experience
      .populate("backupNurse", "name experience")  // same here
      .populate("babyId", "name") // optional: if you store baby name in Baby model

    if (!slots.length) {
      return res.status(404).json({ message: "No slot assignments found for this user." });
    }

    // Step 3: Format the data
    const formattedSlots = slots.map(slot => ({
      babyName: slot.babyName || slot.babyId?.name || "N/A",
      packageName: slot.packageName,
      timeSlot: slot.timeSlot,
      dateRange: slot.dateRange,
      primaryNurse: slot.primaryNurse
        ? {
            name: slot.primaryNurse.name,
            experience: slot.primaryNurse.experience
          }
        : null,
      backupNurse: slot.backupNurse
        ? {
            name: slot.backupNurse.name,
            experience: slot.backupNurse.experience
          }
        : null,
    }));

    // Step 4: Send response
    return res.status(200).json({
      message: "User slot assignments fetched successfully",
      data: formattedSlots
    });

  } catch (error) {
    console.error("Error fetching user slots:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};
