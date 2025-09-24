const CarePackageModel = require("../../Models/CarePackageModel");
const UserSubscriptionModel = require("../../Models/UserSubscriptionModel");
const videoConsultations = require("../../Models/videoConsultations");


exports.makeVideoConsultation = async (req, res) => {
  try {
    const { subscriptionId, babyId, date, time } = req.body;
    const userId = req.userId;

    console.log("Received Date:", date);
    console.log("Received Time:", time);

    // ✅ Check mandatory fields
    if (!subscriptionId || !babyId || !date || !time) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });
    }

    // ✅ Find subscription with carePackage populated
    const subscription = await UserSubscriptionModel.findById(subscriptionId).populate("carePackageId");
    if (!subscription) {
      return res.status(404).json({ success: false, message: "Subscription not found" });
    }

    const carePackage = subscription.carePackageId;
    if (!carePackage) {
      return res.status(404).json({ success: false, message: "Care package not found" });
    }

    // ✅ Count existing consultations for this subscription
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


    // ✅ Date-Time parser (supports multiple formats)
    const parseDateTime = (dateStr, timeStr) => {
      let dd, mm, yyyy;

      // Support YYYY-MM-DD
      let isoMatch = dateStr.match(/(\d{4})-(\d{2})-(\d{2})/);
      if (isoMatch) {
        [_, yyyy, mm, dd] = isoMatch;
      } else {
        // Support DD-MM-YYYY
        let dmyMatch = dateStr.match(/(\d{2})-(\d{2})-(\d{4})/);
        if (!dmyMatch) return null;
        [_, dd, mm, yyyy] = dmyMatch;
      }

      dd = parseInt(dd);
      mm = parseInt(mm) - 1; // JS months are 0-based
      yyyy = parseInt(yyyy);

      let hh, min;

      // Support 24-hour format (HH:mm)
      let time24 = timeStr.match(/^(\d{1,2}):(\d{2})$/);
      if (time24) {
        [__, hh, min] = time24;
        hh = parseInt(hh);
        min = parseInt(min);
        return new Date(yyyy, mm, dd, hh, min, 0);
      }

      // Support 12-hour format (hh:mmAM/PM)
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

    // ✅ Convert received date + time to JS Date
    const selectedDateTime = parseDateTime(date, time);
    if (!selectedDateTime) {
      console.log("Invalid datetime parsed:", selectedDateTime);
      return res.status(400).json({ success: false, message: "Invalid date or time format" });
    }

    // ✅ Cannot schedule in the past
    const now = new Date();
    if (selectedDateTime < now) {
      return res.status(400).json({ success: false, message: "⚠ Cannot schedule a consultation in the past" });
    }

    // ✅ Save new consultation
    const newConsultation = new videoConsultations({
      userId,
      subscriptionId,
      babyId,
      scheduledAt: selectedDateTime, // <-- store combined datetime
      date, // keep original input if needed
      time, // keep original input if needed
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
    const consultations = await videoConsultations
      .find({ userId, status: "approved" })
      .select('doctorName zoomLink date time doctorImage')
      .populate("babyId", "name")
      .sort({ date: -1, time: -1 });

    res.status(200).json({ success: true, consultations });
  } catch (error) {
    console.error("Error fetching user video consultations:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};




