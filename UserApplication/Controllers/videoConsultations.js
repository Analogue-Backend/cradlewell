const { sendPushNotification } = require("../../middlewares/notification");
const adminNotificationModel = require("../../Models/adminNotificationModel");
const CarePackageModel = require("../../Models/CarePackageModel");
const notificationModel = require("../../Models/notificationModel");
const SpecilizationModel = require("../../Models/SpecilizationModel");
const UserModel = require("../../Models/UserModel");
const UserSubscriptionModel = require("../../Models/UserSubscriptionModel");
const videoConsultations = require("../../Models/videoConsultations");


exports.makeVideoConsultation = async (req, res) => {
  try {
    const { subscriptionId, babyId, date, time,specializationId  } = req.body;
    const userId = req.userId;


    if (!subscriptionId || !babyId || !date || !time ||!specializationId ) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });
    }

    const subscription = await UserSubscriptionModel.findById(subscriptionId).populate("carePackageId");
    if (!subscription) {
      return res.status(404).json({ success: false, message: "Subscription not found" });
    }

    const carePackage = subscription.carePackageId;
    if (!carePackage) {
      return res.status(404).json({ success: false, message: "Care package not found" });
    }

    const specialization = await SpecilizationModel.findById(specializationId);
    if (!specialization) {
      return res.status(400).json({ success: false, message: "Specialization not found" });
    }

    const existingConsultations = await videoConsultations.countDocuments({
      subscriptionId,
      status: { $in: ["requested", "completed"] }
    });

    const maxConsultations = parseInt(carePackage.videoConsultationCount || 0);
    if (existingConsultations >= maxConsultations) {
      return res.status(400).json({
        success: false,
        message: `Maximum consultations for this package are limited to ${maxConsultations}`
      });
    }

    const duplicateConsultation = await videoConsultations.findOne({
      subscriptionId,
      date,
      status: { $in: ["requested", "approved"] },
    });

    if (duplicateConsultation) {
      return res.status(400).json({
        success: false,
        message: "You already have a requested consultation for this date.",
      });
    }


    const parseDateTime = (dateStr, timeStr) => {
      let dd, mm, yyyy;

      let isoMatch = dateStr.match(/(\d{4})-(\d{2})-(\d{2})/);
      if (isoMatch) {
        [_, yyyy, mm, dd] = isoMatch;
      } else {
     
        let dmyMatch = dateStr.match(/(\d{2})-(\d{2})-(\d{4})/);
        if (!dmyMatch) return null;
        [_, dd, mm, yyyy] = dmyMatch;
      }

      dd = parseInt(dd);
      mm = parseInt(mm) - 1; 
      yyyy = parseInt(yyyy);

      let hh, min;

      let time24 = timeStr.match(/^(\d{1,2}):(\d{2})$/);
      if (time24) {
        [__, hh, min] = time24;
        hh = parseInt(hh);
        min = parseInt(min);
        return new Date(yyyy, mm, dd, hh, min, 0);
      }

      let time12 = timeStr.match(/(\d{1,2}):(\d{2})(AM|PM)/i);
      if (time12) {
        [__, hh, min, period] = time12;
        hh = parseInt(hh);
        min = parseInt(min);

        if (period.toUpperCase() === "PM" && hh !== 12) hh += 12;
        if (period.toUpperCase() === "AM" && hh === 12) hh = 0;

        return new Date(yyyy, mm, dd, hh, min, 0);
      }

      return null;
    };


    const selectedDateTime = parseDateTime(date, time);
    if (!selectedDateTime) {
      console.log("Invalid datetime parsed:", selectedDateTime);
      return res.status(400).json({ success: false, message: "Invalid date or time format" });
    }

    const now = new Date();
    if (selectedDateTime < now) {
      return res.status(400).json({ success: false, message: "⚠ Cannot schedule a consultation in the past" });
    }

    const newConsultation = new videoConsultations({
      userId,
      subscriptionId,
      specializationId,
      specializationName: specialization.specializationName, 
      babyId,
      scheduledAt: selectedDateTime, 
      date, 
      time, 
      status: "requested",
    });

    await newConsultation.save();

    res.status(201).json({ success: true, message: "Video consultation requested successfully" });
  } catch (error) {
    console.error("Error creating video consultation:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

exports.getUserVideoConsultations = async (req, res) => {
  try {
    const userId = req.userId;

    let consultations = await videoConsultations
      .find({
        userId,
        status: { $in: ["approved", "requested"] }
      })
      .select("doctorName zoomLink date time doctorId status specializationName")
      .populate({
        path: "babyId",
        select: "name"
      })
      .populate({
        path: "doctorId",
        select: "doctorName doctorImage experience specialization",
        populate: {
          path: "specialization",
          model: "Specialization",
          select: "specializationName"
        }
      })
      .sort({ createdAt: -1 });

    consultations = consultations.map(c => ({
      _id: c._id,
      date: c.date,
      time: c.time,
      status: c.status,

      specializationName: c.specializationName || null,

      zoomLink: c.status === "approved" ? c.zoomLink : null,
      baby: c.babyId,

      doctor: c.status === "approved" && c.doctorId ? {
        _id: c.doctorId._id,
        doctorName: c.doctorId.doctorName,
        doctorImage: c.doctorId.doctorImage,
        experience: c.doctorId.experience,
        specialization: c.doctorId.specialization
      } : null
    }));

    return res.status(200).json({
      success: true,
      consultations
    });

  } catch (error) {
    console.error("Error fetching user video consultations:", error);
    return res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};



exports.cancelVideoConsultation = async (req, res) => {
  try {
    const { id, reason } = req.body;
    const userId = req.userId;

    if (!id) {
      return res.status(400).json({ message: "Consultation ID is required" });
    }

    const consultation = await videoConsultations.findOne({ _id: id, userId });

    if (!consultation) {
      return res.status(404).json({
        success: false,
        message: "Consultation not found for this user"
      });
    }

    // Normalize status
    const status = consultation.status?.toLowerCase().trim();

    // Allow cancellation only for specific states
    if (!["requested", "approved"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a ${consultation.status} consultation`
      });
    }

    // Update consultation status
    consultation.status = "cancelled";
    consultation.reasonForCancellation = reason || "Cancelled by user";
    await consultation.save();

    // Find user for notification
    const user = await UserModel.findById(userId);

    await adminNotificationModel.create({
      userId: user._id,
      title: "Cancel Video Consultation",
      description: `${user?.profile?.fullName || "User"} cancelled Video Consultation.`,
      type: "subscription",
    });

    return res.status(200).json({
      success: true,
      message: "Consultation cancelled successfully",
    });

  } catch (error) {
    console.error("Error cancelling consultation:", error);
    return res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};







