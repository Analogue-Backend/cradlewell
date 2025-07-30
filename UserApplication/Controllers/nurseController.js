const UserModel = require("../../Models/UserModel");
const SlotBooking = require("../../Models/SlotAssignmentModel");
const SlotAssignment = require("../../Models/SlotAssignmentModel") 
const { generateOtp } = require("../../middlewares/handlers");
const mongoose = require("mongoose");

// GET /api/user/all-slots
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

const moment = require('moment');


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
      .populate("primaryNurse", "profile.fullName profile.experience phoneNumber")
      .populate("babyId", "name");

    if (!slots || slots.length === 0) {
      return res.status(404).json({ message: "No bookings for today", data: [] });
    }

    // Format response
    const result = slots.map(slot => {
      const todaySlot = slot.dates.find(d =>
        moment(d.date).isSame(moment(), 'day')
      );

      return {
        dateId: todaySlot?._id || null,
        nurseName: slot.primaryNurse?.profile?.fullName || "N/A",
        service: slot.packageName || "N/A",
        experience: `+${slot.primaryNurse?.profile?.experience || 0}`,
        timeSlot: todaySlot?.timeSlot || "N/A",
        phone: slot.primaryNurse?.phoneNumber || "N/A"
      };
    });

    return res.status(200).json({
      message: "Today's nurse booking",
      data: result
    });
  } catch (error) {
    console.error("Error fetching today’s booking:", error);
    return res.status(500).json({ message: "Server error", error });
  }
};

exports.generateCheckoutOtp = async (req, res) => {
  try {
    const { dateId } = req.body;

    if (!dateId) {
      return res.status(400).json({ message: "Missing dateId." });
    }

    // Find the slot assignment that contains the date subdocument with this ID
    const slot = await SlotAssignment.findOne({ "dates._id": dateId });

    if (!slot) {
      return res.status(404).json({ message: "Slot or date entry not found." });
    }

    // Find the specific date entry
    const dateEntry = slot.dates.id(dateId);

    if (!dateEntry) {
      return res.status(404).json({ message: "Date entry not found in slot." });
    }

    // Generate OTP
    const otp = generateOtp();
    dateEntry.checkOutOtp = otp;

    // Save the updated document
    await slot.save();

    return res.status(200).json({
      success: true,
      message: "Checkout OTP generated.",
      otp,
    });
  } catch (error) {
    console.error("Error generating checkout OTP:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

exports.getCheckOutOtp = async (req, res) => {
  try {
    const { dateId } = req.params;

    if (!dateId) {
      return res.status(400).json({ message: "Missing dateId." });
    }

    // Find the slot assignment that contains the date entry with the given ID
    const slot = await SlotAssignment.findOne({ "dates._id": dateId });

    if (!slot) {
      return res.status(404).json({ message: "Slot with the specified date not found." });
    }

    // Extract the correct date entry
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

exports.addReview = async (req, res) => {
  try {
    const { dateId, rating, reviewText } = req.body;

    if (!dateId || !rating || !reviewText) {
      return res.status(400).json({ message: "slotId, rating, and reviewText are required." });
    }

    const review = new SlotAssignment({
      dateId,
      rating,
      reviewText
    });

    await review.save();

    res.status(201).json({
      success: true,
      message: "Review added successfully.",
      data: review
    });
  } catch (error) {
    console.error("Error adding review:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};






