const videoConsultations = require("../../Models/videoConsultations");

exports.makeVideoConsultation = async (req, res) => {
  try {
    const { subscriptionId, babyId, date, time } = req.body;
    const userId = req.userId; 

    if (!subscriptionId || !babyId || !date || !time) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

       const existingConsultations = await videoConsultations.countDocuments({
      subscriptionId,
      status: { $in: ["requested", "completed"] }
    });

    // Check against package limit
    const maxConsultations = parseInt(carePackage.videoConsultationCount || 0);
    if (existingConsultations >= maxConsultations) {
      return res.status(400).json({
        success: false,
        message: `Video consultation limit exceeded. Maximum allowed: ${maxConsultations}`
      });
    }
    const newConsultation = new videoConsultations({
      userId,
      subscriptionId,
        babyId,
        date,
        time,
        status: "requested",  
    });
    await newConsultation.save();

    res.status(201).json({ success: true, message: "Video consultation requested successfully"});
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




