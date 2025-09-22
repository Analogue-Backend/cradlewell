const VideoConsultationSlot = require("../../Models/ConsultationSlot");


exports.getVideoConsultationSlots = async (req, res) => {
  try {
    let { date } = req.query;
    let filter = {};
    if (date) {
      const queryDate = new Date(date);
      queryDate.setHours(0, 0, 0, 0);
      const nextDay = new Date(queryDate);
      nextDay.setDate(queryDate.getDate() + 1);
      filter.date = { $gte: queryDate, $lt: nextDay };
    }

    let slots = await VideoConsultationSlot.find(filter).sort({ date: 1 }).lean();

    // ⏰ Current date & time
    const now = new Date();

    slots = slots.map(slot => {
      // If slot date is today, filter out past times
      const slotDate = new Date(slot.date);
      if (
        slotDate.getFullYear() === now.getFullYear() &&
        slotDate.getMonth() === now.getMonth() &&
        slotDate.getDate() === now.getDate()
      ) {
        slot.timeSlots = slot.timeSlots.filter(ts => {
          const [hours, minutes] = ts.startTime.split(":").map(Number);
          const slotTime = new Date(slotDate);
          slotTime.setHours(hours, minutes, 0, 0);
          return slotTime > now;
        });
      }
      return slot;
    });

   
    slots = slots.filter(slot => slot.timeSlots.length > 0);

    res.json(slots);
  } catch (error) {
    console.error("Error fetching consultation slots:", error.message);
    res.status(500).json({
      message: "Failed to fetch consultation slots",
      error: error.message,
    });
  }
};




