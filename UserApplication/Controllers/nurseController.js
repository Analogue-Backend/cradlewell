const UserModel = require("../../Models/UserModel");
const SlotBooking = require("../../Models/SlotAssignmentModel");

exports.getAllUserSlots = async (req, res) => {
  try {
    const userId = req.userId;

    // 1. Verify the user exists
    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // 2. Fetch all slot assignments for the user
    const slots = await SlotBooking.find({ userId })
      .populate("primaryNurse", "profile.fullName profile.experience profile.phone")
      .populate("backupNurse", "profile.fullName profile.experience profile.phone")
      .populate("babyId", "name");

    if (!slots.length) {
      return res.status(404).json({ message: "No slot assignments found for this user." });
    }

    // 3. Format and send the response
    const formattedSlots = slots.map(slot => ({
      babyName: slot.babyId?.name || slot.babyName || "N/A",
      packageName: slot.packageName,
      timeSlot: slot.timeSlot,
      dateRange: slot.dateRange,
      primaryNurse: slot.primaryNurse
        ? {
            name: slot.primaryNurse.profile?.fullName || slot.primaryNurseName,
            experience: slot.primaryNurse.profile?.experience || "N/A",
            phone: slot.primaryNurse.profile?.phone || null,
          }
        : slot.primaryNurseName
        ? {
            name: slot.primaryNurseName,
            experience: "N/A",
            phone: null,
          }
        : null,
      backupNurse: slot.backupNurse
        ? {
            name: slot.backupNurse.profile?.fullName || slot.backupNurseName,
            experience: slot.backupNurse.profile?.experience || "N/A",
            phone: slot.backupNurse.profile?.phone || null,
          }
        : slot.backupNurseName
        ? {
            name: slot.backupNurseName,
            experience: "N/A",
            phone: null,
          }
        : null,
    }));

    return res.status(200).json({
      message: "User slot assignments fetched successfully",
      data: formattedSlots,
    });
  } catch (error) {
    console.error("Error fetching user slots:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};


exports.getTodayAllocatedNurseForUser = async (req, res) => {
  try {
    const userId = req.userId;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const todaySlots = await SlotBooking.find({
      userId,
      "dateRange.start": { $lte: endOfToday },
      "dateRange.end": { $gte: startOfToday },
    })
      .populate("primaryNurse", "phoneNumber profile.fullName profile.experience")
      .populate("backupNurse", "phoneNumber profile.fullName profile.experience")
      .populate("babyId", "name")
      .populate("userId", "phoneNumber");

    if (!todaySlots.length) {
      return res.status(404).json({
        message: "No nurse allocated for today",
        data: [],
      });
    }

    const formattedSlots = todaySlots.map(slot => {
      const nurse = slot.primaryNurse
        ? {
            name: slot.primaryNurse.profile?.fullName || slot.primaryNurseName || "N/A",
            experience: slot.primaryNurse.profile?.experience || "N/A",
            phone: slot.primaryNurse.phoneNumber || "N/A", // ✅ Corrected here
          }
        : {
            name: slot.primaryNurseName || "N/A",
            experience: "N/A",
            phone: "N/A",
          };

      return {
        babyName: slot.babyId?.name || slot.babyName || "N/A",
        packageName: slot.packageName || "N/A",
        timeSlot: slot.timeSlot || "N/A",
        nurse,
      };
    });

    return res.status(200).json({
      message: "Today's nurse allocation fetched successfully",
      data: formattedSlots,
    });
  } catch (error) {
    console.error("Error in getTodayAllocatedNurseForUser:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};


