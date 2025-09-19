const VideoConsultationSlot = require("../../Models/ConsultationSlot");


// exports.getVideoConsultationSlots = async (req, res) => {
//   try {
//     let { date } = req.query;
//     let filter = {};
//     if (date) {
//       const queryDate = new Date(date);
//       queryDate.setHours(0, 0, 0, 0);
//       const nextDay = new Date(queryDate);
//       nextDay.setDate(queryDate.getDate() + 1);
//       filter.date = { $gte: queryDate, $lt: nextDay };
//     }
//     const slots = await VideoConsultationSlot.find(filter).sort({ date: 1 });
   
//     res.json(slots);
//   } catch (error) {
//     console.error("Error fetching consultation slots:", error.message);
//     res.status(500).json({
//       message: "Failed to fetch consultation slots",
//       error: error.message,
//     });
//   }
// };


exports.getVideoConsultationSlots = async (req, res) => {
  try {
    let { date } = req.query;
    let filter = {};
    const now = new Date();

    if (date) {
      // If client provided a date
      const queryDate = new Date(date);
      queryDate.setHours(0, 0, 0, 0);

      const nextDay = new Date(queryDate);
      nextDay.setDate(queryDate.getDate() + 1);

      filter.date = { $gte: queryDate, $lt: nextDay };
    } else {
      // If no date is provided → default to today onwards (no past dates)
      filter.date = { $gte: now };
    }

    let slots = await VideoConsultationSlot.find(filter).sort({ date: 1 });

    // 🔹 Filter out past times for today
    if (date) {
      const today = new Date();
      const todayStr = today.toISOString().split("T")[0];
      const queryDateStr = new Date(date).toISOString().split("T")[0];

      if (todayStr === queryDateStr) {
        slots = slots.map(slot => {
          const futureTimeSlots = slot.timeSlots.filter(ts => {
            const [hours, minutes] = ts.startTime.split(":").map(Number);
            const slotDateTime = new Date(today);
            slotDateTime.setHours(hours, minutes, 0, 0);
            return slotDateTime > now; // only future slots
          });
          return { ...slot.toObject(), timeSlots: futureTimeSlots };
        }).filter(slot => slot.timeSlots.length > 0); // remove slots with no future times
      }
    }
console.log(slots)
    res.json(slots);
    console.log(slots)
  } catch (error) {
    console.error("Error fetching consultation slots:", error.message);
    res.status(500).json({
      message: "Failed to fetch consultation slots",
      error: error.message,
    });
  }
};

