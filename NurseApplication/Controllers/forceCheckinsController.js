const { handleFileUpload } = require("../../middlewares/auth");
const SlotAssignment = require("../../Models/SlotAssignmentModel");
const User = require("../../Models/UserModel");

exports.forceCheckin = async (req, res) => {
  try {
    const { subscriptionId, dateId, latitude, longitude } = req.body;
    const selfie = req.files?.selfie;
    if (!subscriptionId || !dateId || !latitude || !longitude || !selfie) {
      return res.status(400).json({ message: "Missing required fields." });
    }
    const slot = await SlotAssignment.findOne({ subscriptionId });
    if (!slot) {
      return res.status(404).json({ message: "Slot not found." });
    }
    const dateEntry = slot.dates.id(dateId);
    if (!dateEntry) {
      return res.status(404).json({ message: "Date not found." });
    }
    if (dateEntry.isCheckInCompleted) {
      return res.status(409).json({ message: "Already checked in." });
    }
    const selfieUrl = await handleFileUpload(selfie, "selfies");
    if (!selfieUrl) {
      return res.status(500).json({ message: "Selfie upload failed." });
    }
    const now = new Date();
    const formattedTime = now.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
    dateEntry.isCheckInCompleted = true;
    dateEntry.isForceCheckin = true;
    dateEntry.forceCheckinTime = formattedTime;
    dateEntry.checkInTime = formattedTime;
    dateEntry.selfie = selfieUrl;
    dateEntry.checkoutLocation = {
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
    };
    await slot.save();
    return res.status(200).json({
      message: "Force checkin successful.",
      checkOutTime: formattedTime,
      selfieUrl,
    });
  } catch (error) {
    console.error("Force Checkout Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

// exports.forceCheckOut = async (req ,res) =>{
//   try{
//     const { subscriptionId , dateId ,latitude ,longitude} = req.body;
//     const selfie = req.files?.selfie;
//        if (!subscriptionId || !dateId || !latitude || !longitude || !selfie) {
//       return res.status(400).json({ message: "Missing required fields." });
//     }
//     const slot = await SlotAssignment.findOne({ subscriptionId });
//     if (!slot) {
//       return res.status(404).json({ message: "Slot not found." });
//     }
//      const dateEntry = slot.dates.id(dateId);
//     if (!dateEntry) {
//       return res.status(404).json({ message: "Date not found." });
//     }
//     if (dateEntry.isCheckInCompleted) {
//       return res.status(409).json({ message: "Already checked in." });
//     }
//     const selfieUrl = await handleFileUpload(selfie, "selfies");
//     if (!selfieUrl) {
//       return res.status(500).json({ message: "Selfie upload failed." });
//     }
//     const now = new Date();
//     const formattedTime = now.toLocaleTimeString("en-IN", {
//       hour: "2-digit",
//       minute: "2-digit",
//       hour12: true,
//     });
//     dateEntry.isCheckoutCompleted = true;
//     dateEntry.isForceCheckOut = true;
//     dateEntry.forceCheckOutTime = formattedTime;
//     dateEntry.checkOutTime = formattedTime;
//     dateEntry.selfie2 = selfieUrl;
//     dateEntry.checkInLocation ={
//       latitude: parseFloat(latitude),
//       longitude: parseFloat(longitude),
//     };
//      await slot.save();
//     return res.status(200).json({
//       message: "Force checkin successful.",
//       checkInTime: formattedTime,
//       selfieUrl,
//     });
//  } catch (error) {
//     console.error("Force Checkout Error:", error);
//     return res.status(500).json({ message: "Internal Server Error" });
//   }
//   };






exports.addNurseReviewToUser = async (req, res) => {
  try {
    const { subscriptionId, dateId, reviewText } = req.body;

    if (!subscriptionId || !dateId) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    if (!reviewText || reviewText.trim() === "") {
      return res.status(400).json({ message: "Review text cannot be empty." });
    }

    const slot = await SlotAssignment.findOne({ subscriptionId });
    if (!slot) {
      return res.status(404).json({ message: "Slot not found." });
    }

    const dateEntry = slot.dates.id(dateId);
    if (!dateEntry) {
      return res.status(404).json({ message: "Date not found." });
    }

    const user = await User.findById(slot.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }
    const nurseId = dateEntry.primaryNurse;

    user.nurseReviews.push({
      nurseId,
      reviewText,
      reviewDate: new Date()
    });

    await user.save();

    return res.status(200).json({ message: "Review added successfully." });

  } catch (error) {
    console.error("Error adding review:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};


