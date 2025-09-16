const Nurse = require("../../Models/NurseModel");
const Booking = require("../../Models/Booking");

exports.getDailyNurseReport = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    // Fetch all nurses who have bookings today, along with slot times
    const nursesWithBookings = await Booking.aggregate([
      { $unwind: "$bookings" },
      {
        $match: {
          "bookings.date": { $gte: today, $lt: tomorrow }
        }
      },
      {
        $group: {
          _id: "$nurseId",
          statuses: { $push: "$bookings.status" },
          slots: { $push: "$bookings.timeSlot" }   // 👈 collect slot times
        }
      }
    ]);
    console.log("isjiojoijio",nursesWithBookings);

    // Group nurse IDs by status
    const activeIds = [];
    const sickIds = [];
    const casualIds = [];
    const pausedIds = [];

    // also keep slot mapping
    const slotMap = {};
    nursesWithBookings.forEach(nurse => {
      slotMap[nurse._id.toString()] = nurse.slots; // 👈 store slots
      if (nurse.statuses.includes("booked")) activeIds.push(nurse._id);
      if (nurse.statuses.includes("sick-leave")) sickIds.push(nurse._id);
      if (nurse.statuses.includes("casual-leave")) casualIds.push(nurse._id);
      if (nurse.statuses.includes("paused")) pausedIds.push(nurse._id);
    });

    // Fetch nurse details and attach slot times
    const attachSlots = (nurseList) =>
      nurseList.map(n => {
        const obj = n.toObject();
        obj.slots = slotMap[n._id.toString()] || [];
        return obj;
      });

    const [activeNursesRaw, sickNursesRaw, casualNursesRaw, pausedNursesRaw] = await Promise.all([
      Nurse.find({ _id: { $in: activeIds } }),
      Nurse.find({ _id: { $in: sickIds } }),
      Nurse.find({ _id: { $in: casualIds } }),
      Nurse.find({ _id: { $in: pausedIds } }),
    ]);

    const activeNurses = attachSlots(activeNursesRaw);
    const sickNurses = attachSlots(sickNursesRaw);
    const casualNurses = attachSlots(casualNursesRaw);
    const pausedNurses = attachSlots(pausedNursesRaw);
    console.log(activeNurses);

    return res.render("nurseReport", {
      totalNurses: nursesWithBookings.length,
      activeCount: activeNurses.length,
      sickLeaveCount: sickNurses.length,
      casualLeaveCount: casualNurses.length,
      pausedCount: pausedNurses.length,
      activeNurses,
      sickNurses,
      casualNurses,
      pausedNurses,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    console.error("Error generating booking report:", error);
    req.flash("error", "Failed to load nurse booking report");
    return res.redirect("/admin/dashboard");
  }
};
