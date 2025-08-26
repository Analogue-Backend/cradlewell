const Nurse = require("../../Models/NurseModel");
const Booking = require("../../Models/Booking");

// Get all nurses with calendar
exports. getNurseCalander = async (req, res) => {
  try {
    const nurses = await Nurse.find().select("profile.fullName profile.image");

    // Fetch bookings for each nurse
    const nurseCalendars = await Promise.all(
      nurses.map(async (nurse) => {
        const bookings = await Booking.find({ nurseId: nurse._id });
        return {
          nurseId: nurse._id,
          fullName: nurse.profile.fullName,
          image: nurse.profile.image,
          bookings: bookings.flatMap((b) =>
            b.bookings.map((bk) => ({
              date: bk.date,
              timeSlot: bk.timeSlot,
              status: bk.status,
            }))
          ),
        };
      })
    );

    res.render("nurseCalendar", { nurseCalendars });
  } catch (error) {
    console.error(error);
    res.status(500).send("Error fetching nurse calendars");
  }
};


