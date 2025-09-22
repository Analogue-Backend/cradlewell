const videoConsultations = require("../../Models/videoConsultations");

exports.makeVideoConsultation = async (req, res) => {
  try {
    const { subscriptionId, babyId, date, time } = req.body;
    const userId = req.userId;

    if (!subscriptionId || !babyId || !date || !time) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

<<<<<<< Updated upstream
       const existingConsultations = await videoConsultations.countDocuments({
      subscriptionId,
      status: { $in: ["requested", "completed"] }
    });

 
    const maxConsultations = parseInt(carePackage.videoConsultationCount || 0);
    if (existingConsultations >= maxConsultations) {
      return res.status(400).json({
        success: false,
        message: `Video consultation limit exceeded. Maximum allowed: ${maxConsultations}`
      });
    }
=======
    // --- Parse date & time ---
    const parseDateTime = (dateStr, timeStr) => {
      // Expecting dateStr in DD-MM-YYYY
      const dateMatch = dateStr.match(/(\d{2})-(\d{2})-(\d{4})/);
      if (!dateMatch) return null;

      let [_, dd, mm, yyyy] = dateMatch;
      dd = parseInt(dd);
      mm = parseInt(mm) - 1; // JS months are 0-indexed
      yyyy = parseInt(yyyy);

      // Expecting time in 12-hour format like "10:30AM"
      const timeMatch = timeStr.match(/(\d{1,2}):(\d{2})(AM|PM)/i);
      if (!timeMatch) return null;

      let [__, hh, min, period] = timeMatch;
      hh = parseInt(hh);
      min = parseInt(min);

      if (period.toUpperCase() === "PM" && hh !== 12) hh += 12;
      if (period.toUpperCase() === "AM" && hh === 12) hh = 0;

      return new Date(yyyy, mm, dd, hh, min, 0);
    };

    const selectedDateTime = parseDateTime(date, time);
    if (!selectedDateTime) {
      return res.status(400).json({ success: false, message: "Invalid date or time format" });
    }

    const now = new Date();
    if (selectedDateTime < now) {
      return res.status(400).json({ success: false, message: "⚠ Cannot schedule a consultation in the past" });
    }

    // --- Save consultation ---
>>>>>>> Stashed changes
    const newConsultation = new videoConsultations({
      userId,
      subscriptionId,
      babyId,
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




