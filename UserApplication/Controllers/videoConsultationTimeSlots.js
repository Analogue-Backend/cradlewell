const VideoConsultationSlot = require("../../Models/ConsultationSlot");


exports.getVideoConsultationSlots = async (req, res) => {
  try {
    let { date } = req.query;

    let filter = {};
    if (date) {
      // Ensure only date part is considered
      const queryDate = new Date(date);
      queryDate.setHours(0, 0, 0, 0);

      const nextDay = new Date(queryDate);
      nextDay.setDate(queryDate.getDate() + 1);

      filter.date = { $gte: queryDate, $lt: nextDay };
    }

    const slots = await VideoConsultationSlot.find(filter).sort({ date: 1 });

    if (!slots || slots.length === 0) {
      return res.status(404).json({ message: "No consultation slots found" });
    }

    res.json(slots);
  } catch (error) {
    console.error("Error fetching consultation slots:", error.message);
    res.status(500).json({
      message: "Failed to fetch consultation slots",
      error: error.message,
    });
  }
};
