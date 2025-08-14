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
        zoomLink: `https://zoom.us/j/${Math.random().toString(36).substring(2, 15)}`
    });
    await newConsultation.save();

    res.status(201).json({ success: true, message: "Video consultation requested successfully", consultation: newConsultation });
  } catch (error) {
    console.error("Error creating video consultation:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};