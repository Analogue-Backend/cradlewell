const Nurse = require("../../Models/NurseModel");
const SlotAssignment = require("../../Models/SlotAssignmentModel");
const Booking = require("../../Models/Booking");

exports.getDailyNurseReport = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const slotNurses = await SlotAssignment.distinct("dates.primaryNurse");
    const totalNurses = slotNurses.length;
    const bookingNurses = await Booking.find({
      "bookings.date": { $gte: today, $lt: tomorrow },
      "bookings.status": "booked"
    }).distinct("nurseId");

    const todaySlotNurses = await SlotAssignment.find({
      "dates.date": { $gte: today, $lt: tomorrow }
    }).distinct("dates.primaryNurse");

    const activeNurseIds = [...new Set([...todaySlotNurses, ...bookingNurses])];

    const absentNurses = await Booking.find({
      "bookings.date": { $gte: today, $lt: tomorrow },
      "bookings.status": { $in: ["sick-leave", "casual-leave", "paused"] }
    }).distinct("nurseId");
    const nurses = await Nurse.find({ _id: { $in: slotNurses } });

    return res.render("nurseReport", {
      totalNurses,                            
      activeCount: activeNurseIds.length,     
      inactiveCount: totalNurses - activeNurseIds.length,
      absenteeCount: absentNurses.length,
      nurses,                                
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    console.error(error);
    req.flash("error", "Failed to load report");
    return res.redirect("/admin/dashboard");
  }
};
