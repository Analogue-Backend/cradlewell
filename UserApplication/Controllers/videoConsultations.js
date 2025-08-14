const videoConsultations = require("../../Models/videoConsultations");

exports.makeVideoConsultation = async (req, res) => {
  try {
    const { subscriptionId, babyId, date, time } = req.body;
    const userId = req.userId; // Assuming from auth middleware

    // Validate required fields
    if (!subscriptionId || !babyId || !date || !time) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }
    // Create new video consultation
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
    const userId = req.userId; // assuming this is set by auth middleware

    const consultations = await videoConsultations
      .find({ userId })
      .select('doctorName zoomLink date time') // only these fields
      .sort({ date: -1, time: -1 });

    if (!consultations || consultations.length === 0) {
      return res.status(404).json({ success: false, message: "No consultations found for this user" });
    }

    res.status(200).json({ success: true, consultations });
  } catch (error) {
    console.error("Error fetching user video consultations:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};




