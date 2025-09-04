const SlotAssignmentModel = require("../../Models/SlotAssignmentModel");
const UserModel = require("../../Models/UserModel");
const mongoose = require("mongoose");

exports.addReviewToUser = async (req, res) => {
  try {
    const nurseId = req.nurseId;
    const { subscriptionId, dateId, reviewText } = req.body;

    if (!subscriptionId || !dateId || !reviewText) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    const slot = await SlotAssignmentModel.findOne({ subscriptionId }).populate("userId");
    if (!slot) {
      return res.status(404).json({ message: "Slot not found." });
    }

    const dateEntry = slot.dates.id(dateId);
    if (!dateEntry) {
      return res.status(404).json({ message: "Date not found." });
    }

    if (dateEntry.review) {
      return res.status(400).json({ message: "Review already exists for this date." });
    }

    const user = await UserModel.findById(slot.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    user.nurseReviews.push({
      nurseId,
      reviewText,
      reviewDate: new Date(),
    });

    // ✅ Fix: use dateEntry
    dateEntry.isReviewSubmitted = true;

    await user.save();
    await slot.save(); // ✅ save slot to persist isReviewSubmitted

    return res.status(200).json({ message: "You are successfully submitted!" });
  } catch (error) {
    console.error("Error adding review:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};


exports.getNurseReviews = async (req, res) => {
  try {
    const nurseId = req.nurseId; 
    console.log(nurseId);

    if (!nurseId) {
      return res.status(400).json({ message: "Nurse ID is required" });
    }

    const result = await SlotAssignmentModel.aggregate([
      { $unwind: "$dates" },
      { 
        $match: { 
          "dates.primaryNurse": new mongoose.Types.ObjectId(nurseId),
          "dates.rating": { $ne: null }
        }
      },
      {
        $group: {
          _id: null,
          averageRating: { $avg: "$dates.rating" }
        }
      }
    ]);

    if (!result.length) {
      // ✅ No reviews → send 0 instead of 404
      return res.status(200).json({ averageRating: 0 });
    }

    return res.status(200).json({ averageRating: Number(result[0].averageRating.toFixed(2)) });

  } catch (error) {
    console.error("Error fetching nurse average rating:", error);
    return res.status(500).json({ message: "Internal server error", error: error.message });
  }
};

