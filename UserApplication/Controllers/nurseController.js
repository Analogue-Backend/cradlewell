const SlotAssignmentModel = require("../../Models/SlotAssignmentModel");
const SlotAssignment = require("../../Models/SlotAssignmentModel")
const moment = require('moment');
const mongoose = require("mongoose");
const Nurse = require("../../Models/NurseModel")
const { sendPushNotification } = require("../../middlewares/notification");
const notificationModel = require("../../Models/notificationModel");
const UserModel = require("../../Models/UserModel");

exports.getAllUserSlots = async (req, res) => {
  try {
    const userId = req.userId;
    const slots = await SlotAssignment.find({ userId });
    if (!slots || slots.length === 0) {
      return res.status(404).json({ success: false, message: "No slots found" });
    }

    return res.status(200).json({ success: true, slots });
  } catch (error) {
    console.error("Error fetching all user slots:", error);
    return res.status(500).json({ success: false, message: "Server error", error });
  }
};
exports.getTodaysUserNurseBooking = async (req, res) => {
  try {
    const userId = req.userId;
    const startOfDay = moment().startOf('day').toDate();
    const endOfDay = moment().endOf('day').toDate();
   const slots = await SlotAssignment.find({
      userId,
      dates: {
        $elemMatch: {
          date: { $gte: startOfDay, $lte: endOfDay }
        }
      }
    })
      .populate("dates.primaryNurse", "profile.fullName profile.experience profile.image phoneNumber averageRating")
      .populate({
        path: "subscriptionId",
        model: "UserSubscription",
        select: "isTrial isNurseAssigned"
      })
      .populate("babyId", "name");
     const result = slots.map(slot => {
      const todaySlot = slot.dates.find(d =>
        moment(d.date).isSame(moment(), 'day')
      );
    //  If today's slot exists but isPaused = true, skip it
      if (!todaySlot || todaySlot.isPaused) {
        return null;
      }
      return {
        subscriptionId: slot.subscriptionId || null,
        dateId: todaySlot?._id || null,
        nurseName: todaySlot?.primaryNurse?.profile?.fullName || "N/A",
        nurseImage: todaySlot?.primaryNurse?.profile?.image || "N/A",
        service: slot.packageName || "N/A",
        experience: `+${todaySlot?.primaryNurse?.profile?.experience || 0}`,
        timeSlot: todaySlot?.timeSlot || "N/A",
        phone: todaySlot?.primaryNurse?.phoneNumber || "N/A",
        checkInOtp:todaySlot?.checkInOtp,
        checkOutOtp:todaySlot?.checkOutOtp,
        isCheckInCompleted:todaySlot?.isCheckInCompleted,
        isCheckoutCompleted:todaySlot?.isCheckoutCompleted,
        isTrial: slot.subscriptionId?.isTrial || false,
        isNurseAssigned:slot.subscriptionId?.isNurseAssigned,
        averageRating: todaySlot?.primaryNurse?.averageRating || "0"
      };
    }).filter(Boolean);
   return res.status(200).json({
      message: "Today's nurse booking",
      data: result
    });

  } catch (error) {
    console.error("Error fetching today’s booking:", error);
    return res.status(500).json({ message: "Server error", error });
  }
};



exports.getCheckOutOtp = async (req, res) => {
  try {
    const { dateId } = req.params;
   if (!dateId) {
      return res.status(400).json({ message: "Missing dateId." });
    }
   const slot = await SlotAssignment.findOne({ "dates._id": dateId });
   if (!slot) {
      return res.status(404).json({ message: "Slot with the specified date not found." });
    }
    const dateEntry = slot.dates.id(dateId);
  if (!dateEntry) {
      return res.status(404).json({ message: "Date entry not found in slot." });
    }
  return res.status(200).json({
      success: true,
      message: "Checkout OTP fetched successfully.",
      checkOutOtp: dateEntry.checkOutOtp || null
    });
  } catch (error) {
    console.error("Error fetching checkout OTP:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};


exports.getCheckInOtp = async (req, res) => {
  try {
    const { dateId } = req.params;
    if (!dateId) {
      return res.status(400).json({ message: "Missing dateId." });
    }
   const slot = await SlotAssignment.findOne({ "dates._id": dateId });
   if (!slot) {
      return res.status(404).json({ message: "Slot with the specified date not found." });
    }
    const dateEntry = slot.dates.id(dateId);
    if (!dateEntry) {
      return res.status(404).json({ message: "Date entry not found in slot." });
    }
   return res.status(200).json({
      success: true,
      message: "Checkin OTP fetched successfully.",
      checkInOtp: dateEntry.checkInOtp || null
    });
  } catch (error) {
    console.error("Error fetching checkout OTP:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};



exports.giveReview = async (req, res) => {
  try {
    const { dateId } = req.params;
    const { rating, reviewText } = req.body;

    if ( !reviewText) {
      return res.status(400).json({ message: " ReviewText is required." });
    }

    const slotAssignment = await SlotAssignment.findOne({ "dates._id": dateId });
    if (!slotAssignment) {
      return res.status(404).json({ message: "Date not found in any slot assignment." });
    }

    const dateItem = slotAssignment.dates.id(dateId);
    if (!dateItem) {
      return res.status(404).json({ message: "Date not found." });
    }

    // ✅ Save rating and review
    dateItem.rating = rating;
    dateItem.reviewText = reviewText;
    await slotAssignment.save();

    // ✅ Update nurse's average rating
    if (dateItem.primaryNurse) {
      const nurseId = dateItem.primaryNurse;

      const result = await SlotAssignment.aggregate([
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

      const avgRating = result.length > 0 ? result[0].averageRating.toFixed(2) : "0.00";

      await Nurse.findByIdAndUpdate(
        nurseId,
        { averageRating: avgRating },
        { new: true }
      );
    }

    const user = await UserModel.findById(slotAssignment.userId);

    if (user?.fcmToken && user?.fcmTokenType) {
      const title = "⭐ Review Submitted";
      const body = `Thank you for rating your nurse with ${rating}⭐. Your feedback helps us improve 🙏.`;

      const response = await sendPushNotification(
        user._id,
        user.fcmToken,
        user.fcmTokenType,
        title,
        body,
        { type: "review", dateId }
      );

      // ✅ Save notification in DB
      await notificationModel.create({
        title,
        body,
        recipients: [
          {
            userId: user._id,
            fcmToken: user.fcmToken,
            fcmTokenType: user.fcmTokenType,
            responseId: response.responseId || null,
            read: false,
          },
        ],
        status: response.success ? "sent" : "failed",
        type: "review",
      });
    }

    return res.status(200).json({ 
      message: "Review submitted successfully, nurse rating updated, and notification sent." 
    });

  } catch (error) {
    console.error("Review submission error:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};



exports.getNurseReviews = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }
     const result = await SlotAssignmentModel.aggregate([
      { $unwind: "$dates" },
      {
        $match: {
          "dates.primaryNurse": new mongoose.Types.ObjectId(userId),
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
    const averageRating = result.length ? result[0].averageRating.toFixed(2) : 0;
     return res.status(200).json({ averageRating });

  } catch (error) {
    console.error("Error fetching nurse average rating:", error);
    return res.status(500).json({ message: "Internal server error", error: error.message });
  }
};









