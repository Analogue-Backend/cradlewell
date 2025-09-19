const videoConsultations = require("../../Models/videoConsultations");

exports.makeVideoConsultation = async (req, res) => {
  try {
    const { subscriptionId, babyId, date, time } = req.body;
    const userId = req.userId; 

    if (!subscriptionId || !babyId || !date || !time) {
      return res.status(400).json({ success: false, message: "All fields are required" });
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

    // Get today's date in YYYY-MM-DD format
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    const todayStr = `${yyyy}-${mm}-${dd}`;

    // Fetch all approved consultations for the user for today
    const consultations = await videoConsultations
      .find({ userId, status: "approved", date: todayStr })
      .select("doctorName zoomLink date time doctorImage")
      .populate("babyId", "name")
      .sort({ time: 1 }); // sort by time ascending

    // Filter out consultations where time has already passed
    const now = new Date();
    const upcomingConsultations = consultations.filter((c) => {
      // Combine today's date with consultation time to create a Date object
      const [hours, minutes] = c.time.split(":").map(Number);
      const consultationTime = new Date(today);
      consultationTime.setHours(hours, minutes, 0, 0);
      return consultationTime > now;
    });

    res.status(200).json({ success: true, consultations: upcomingConsultations });

  } catch (error) {
    console.error("Error fetching user video consultations:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};




