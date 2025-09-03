const UserModel = require("../../Models/UserModel");
const Booking = require("../../Models/Booking");
const UserSubscription = require("../../Models/UserSubscriptionModel");
const SlotAssignment = require("../../Models/SlotAssignmentModel");
const DeleteAccount = require("../../Models/deleteAccountModel");

exports.deleteAccount = async (req, res) => {
  try {
    const userId = req.userId; // auth middleware provides this
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ message: "Reason is required" });
    }

    // ✅ Find user
    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // ✅ Save delete reason
    await DeleteAccount.create({
      userName: user.userName,
      phone: user.phoneNumber,
      reason,
     
    });

    // ✅ Delete related data
    await Promise.all([
      Booking.deleteMany({ nurseId: userId }),            // if nurseId links to user
      UserSubscription.deleteMany({ userId }),
      SlotAssignment.deleteMany({ userId })
    ]);

    // ✅ Finally delete user
    await UserModel.findByIdAndDelete(userId);

    return res.status(200).json({ message: "Account and related data deleted successfully" });

  } catch (error) {
    console.error("Error deleting account:", error);
    return res.status(500).json({ message: "Internal server error", error: error.message });
  }
};
