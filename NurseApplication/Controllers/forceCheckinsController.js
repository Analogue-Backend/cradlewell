const { handleFileUpload } = require("../../middlewares/auth");
const SlotAssignment = require("../../Models/SlotAssignmentModel");
const User = require("../../Models/UserModel");
const UserSubscriptionModel = require("../../Models/UserSubscriptionModel");
const notificationModel = require("../../Models/notificationModel");
const { sendPushNotification } = require("../../middlewares/notification");
const NurseModel = require('../../Models/NurseModel');
const adminNotificationModel = require("../../Models/adminNotificationModel");

exports.forceCheckin = async (req, res) => {
  try {
    const { subscriptionId, dateId, latitude, longitude ,address} = req.body;
    console.log(subscriptionId, dateId)
    const selfie = req.files?.selfie;
    if (!subscriptionId || !dateId || !latitude || !longitude || !selfie) {
      return res.status(400).json({ message: "Missing required fields." });
    }
     const slot = await SlotAssignment.findOne({ subscriptionId })
      .populate("dates.primaryNurse", "name")
      .populate("dates.backupNurse", "name");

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
    dateEntry.checkInAddress = address || "Not Provided";
    await slot.save();
  
     
    const nurseName =
      dateEntry.primaryNurse?.name || dateEntry.backupNurse?.name || "Unknown Nurse";

    await adminNotificationModel.create({
      subscriptionId,
      title: "Force Check-in",
      description: `Force check-in was performed by Nurse ${nurseName} for subscription ${subscriptionId} on ${now.toDateString()} at ${formattedTime}.`,
      type: "forceCheckin",
    });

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

exports.forceCheckOut = async (req, res) => {
  try {
    const { subscriptionId, dateId, latitude, longitude ,address} = req.body;
    console.log(subscriptionId, dateId);

    const selfie = req.files?.selfie;
    if (!subscriptionId || !dateId || !latitude || !longitude || !selfie) {
      return res.status(400).json({ message: "Missing required fields." });
    }

   const slot = await SlotAssignment.findOne({ subscriptionId })
      .populate("dates.primaryNurse", "name")
      .populate("dates.backupNurse", "name");

    if (!slot) {
      return res.status(404).json({ message: "Slot not found." });
    }

    const dateEntry = slot.dates.id(dateId);
    if (!dateEntry) {
      return res.status(404).json({ message: "Date not found." });
    }
    

    if (dateEntry.isCheckoutCompleted) {
      return res.status(409).json({ message: "Already checked out." });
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

    dateEntry.isCheckoutCompleted = true;
    dateEntry.isForceCheckOut = true;
    dateEntry.forceCheckOutTime = formattedTime;
    dateEntry.checkOutTime = formattedTime;
    dateEntry.selfie2 = selfieUrl;
    dateEntry.checkInLocation = {
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
    };
    dateEntry.checkOutAddress = address || "Not Provided";
    
      if (dateEntry.checkInTime) {
      const [inHour, inMinute, inMeridian] = dateEntry.checkInTime.match(/(\d+):(\d+)\s*(AM|PM)/i).slice(1);
      const [outHour, outMinute, outMeridian] = formattedTime.match(/(\d+):(\d+)\s*(AM|PM)/i).slice(1);

      const checkInDateObj = new Date(dateEntry.date);
      checkInDateObj.setHours(
        inMeridian.toUpperCase() === "PM" && inHour !== "12" ? parseInt(inHour) + 12 : parseInt(inHour),
        parseInt(inMinute),
        0,
        0
      );

      const checkOutDateObj = new Date(dateEntry.date);
      checkOutDateObj.setHours(
        outMeridian.toUpperCase() === "PM" && outHour !== "12" ? parseInt(outHour) + 12 : parseInt(outHour),
        parseInt(outMinute),
        0,
        0
      );

      const servedMinutes = Math.max(0, Math.floor((checkOutDateObj - checkInDateObj) / 60000));
      const hours = Math.floor(servedMinutes / 60);
      const minutes = servedMinutes % 60;
      const formattedServed = `${hours}h ${minutes}m`;

      dateEntry.timeServed = formattedServed;
    }

    await slot.save();

    const subscription = await UserSubscriptionModel.findById(subscriptionId).populate("userId");
    if (!subscription || !subscription.userId) {
      return res.status(404).json({ message: "User not found for this subscription." });
    }

    const user = subscription.userId;

    const title = "📝 Give Review";
    const body = `Please provide your feedback for the service on 📅 ${dateEntry.date.toDateString()} ⏰ ${dateEntry.timeSlot}.`;

    if (user?.fcmToken && user?.fcmTokenType) {
      const response = await sendPushNotification(
        user._id,
        user.fcmToken,
        user.fcmTokenType,
        title,
        body,
        { type: "give-review", subscriptionId: subscriptionId.toString(), dateId: dateId.toString() }
      );

      await notificationModel.create({
        title,
        body,
        recipients: [
          {
            userId: user._id,
            fcmToken: user.fcmToken,
            fcmTokenType: user.fcmTokenType,
            responseId: response?.responseId || null,
            read: false,
          },
        ],
        status: response?.success ? "sent" : "failed",
        type: "give-review",
        subscriptionId, 
        dateId,          
      });
    }
 const nurseName =
      dateEntry.primaryNurse?.name || dateEntry.backupNurse?.name || "Unknown Nurse";

       await adminNotificationModel.create({
      subscriptionId,
      title: "Force Check-Out",
      description: `Force check-out was performed by Nurse ${nurseName}  on ${now.toDateString()} at ${formattedTime}.`,
      type: "forceCheckout",
    });

    return res.status(200).json({
      message: "Force checkout successful.",
      checkOutTime: formattedTime,
      selfieUrl,
    });

  } catch (error) {
    console.error("Force Checkout Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};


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


