const SlotAssignmentModel = require("../../Models/SlotAssignmentModel");
const UserModel = require("../../Models/UserModel");

exports.addReviewToUser = async (req, res) => {
  try {
    const nurseId = req.nurseId;
    const { subscriptionId, dateId, reviewText } = req.body;

    if (!subscriptionId || !dateId || !reviewText ) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    // 1️⃣ Find the slot by subscription ID
    const slot = await SlotAssignmentModel.findOne({ subscriptionId }).populate("userId");
    if (!slot) {
      return res.status(404).json({ message: "Slot not found." });
    }

    // 2️⃣ Find the date entry
    const dateEntry = slot.dates.id(dateId);
    if (!dateEntry) {
      return res.status(404).json({ message: "Date not found." });
    }

    // Optional: if you still want to prevent multiple reviews per date
    if (dateEntry.review) {
      return res.status(400).json({ message: "Review already exists for this date." });
    }

    // 4️⃣ Save review in User model
    const user = await UserModel.findById(slot.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    user.nurseReviews.push({
      nurseId,
      reviewText,
      reviewDate: new Date(),
    });

    await user.save();

    return res.status(200).json({ message: "You are successfully submitted!" });
  } catch (error) {
    console.error("Error adding review:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};
