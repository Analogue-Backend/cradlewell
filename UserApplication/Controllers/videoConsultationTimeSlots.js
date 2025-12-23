const VideoConsultationSlot = require("../../Models/ConsultationSlot");
const SpecilizationModel = require("../../Models/SpecilizationModel");


// exports.getVideoConsultationSlots = async (req, res) => {
//   try {
//     const { date, specializationId } = req.body;

//     console.log(date, specializationId)

//     let filter = {};
   
//     // If date is passed → get that date only
//     if (date) {
//       const queryDate = new Date(date);
//       queryDate.setHours(0, 0, 0, 0);
//       const nextDay = new Date(queryDate);
//       nextDay.setDate(queryDate.getDate() + 1);

//       filter.date = { $gte: queryDate, $lt: nextDay };
//     }

//     let slots = await VideoConsultationSlot.find(filter)
//       .sort({ date: 1 })
//       .lean();

//     // Filter by specialization if provided
//     if (specializationId) {
//       const specialization = await SpecilizationModel.findById(specializationId);
//       if (specialization) {
//         const specializationName = specialization.specializationName;

//         slots = slots.map(slot => {
//           slot.timeSlots = slot.timeSlots.filter(
//             ts => ts.specialization === specializationName
//           );
//           return slot;
//         });

//         // Remove empty days
//         slots = slots.filter(slot => slot.timeSlots.length > 0);
//       }
//     }

//     // Filter past times for today
//     const now = new Date();
//     slots = slots.map(slot => {
//       const slotDate = new Date(slot.date);
//       if (
//         slotDate.getFullYear() === now.getFullYear() &&
//         slotDate.getMonth() === now.getMonth() &&
//         slotDate.getDate() === now.getDate()
//       ) {
//         slot.timeSlots = slot.timeSlots.filter(ts => {
//           const [hours, minutes] = ts.startTime.split(":").map(Number);
//           const slotTime = new Date(slotDate);
//           slotTime.setHours(hours, minutes, 0, 0);
//           return slotTime > now; // keep only future times
//         });
//       }
//       return slot;
//     });

//     // Remove empty days
//     slots = slots.filter(slot => slot.timeSlots.length > 0);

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
    const { date, specializationId } = req.body;

    // -------------------- REQUIRED VALIDATION --------------------
    if (!date || !specializationId) {
      return res.status(400).json({
        success: false,
        message: "date and specializationId are required",
      });
    }

    // -------------------- DATE FILTER --------------------
    const queryDate = new Date(date);
    queryDate.setHours(0, 0, 0, 0);

    const nextDay = new Date(queryDate);
    nextDay.setDate(queryDate.getDate() + 1);

    const filter = {
      date: { $gte: queryDate, $lt: nextDay },
    };

    // -------------------- FETCH SLOTS --------------------
    let slots = await VideoConsultationSlot.find(filter)
      .sort({ date: 1 })
      .lean();

    if (!slots.length) {
      return res.status(200).json([]);
    }

    // -------------------- SPECIALIZATION VALIDATION --------------------
    const specialization = await SpecilizationModel.findById(specializationId);
    if (!specialization) {
      return res.status(404).json({
        success: false,
        message: "Specialization not found",
      });
    }

    const specializationName = specialization.specializationName;

    // -------------------- FILTER BY SPECIALIZATION --------------------
    slots = slots.map((slot) => ({
      ...slot,
      timeSlots: slot.timeSlots.filter(
        (ts) => ts.specialization === specializationName
      ),
    }));

    // Remove empty days
    slots = slots.filter((slot) => slot.timeSlots.length > 0);

    // -------------------- FILTER PAST TIMES (TODAY ONLY) --------------------
    const now = new Date();

    slots = slots.map((slot) => {
      const slotDate = new Date(slot.date);

      const isToday =
        slotDate.getFullYear() === now.getFullYear() &&
        slotDate.getMonth() === now.getMonth() &&
        slotDate.getDate() === now.getDate();

      if (isToday) {
        slot.timeSlots = slot.timeSlots.filter((ts) => {
          const [hours, minutes] = ts.startTime.split(":").map(Number);
          const slotTime = new Date(slotDate);
          slotTime.setHours(hours, minutes, 0, 0);
          return slotTime > now;
        });
      }

      return slot;
    });

    // Remove empty days again
    slots = slots.filter((slot) => slot.timeSlots.length > 0);

    // -------------------- FINAL RESPONSE --------------------
    return res.status(200).json({
      success: true,
      date,
      specializationId,
      slots,
    });

  } catch (error) {
    console.error("Error fetching consultation slots:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch consultation slots",
      error: error.message,
    });
  }
};





