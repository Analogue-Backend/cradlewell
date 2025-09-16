const Nurse = require("../../Models/NurseModel");
const Booking = require("../../Models/Booking");

// Get only nurses who have bookings with their calendar (optimized)
exports.getNurseCalander = async (req, res) => {
  try {
    // Use aggregation to get nurses with their bookings in a single query
    const nurseCalendars = await Booking.aggregate([
      {
        // Unwind the bookings array to work with individual booking objects
        $unwind: "$bookings"
      },
      {
        // Group by nurseId and collect all bookings
        $group: {
          _id: "$nurseId",
          bookings: {
            $push: {
              date: "$bookings.date",
              timeSlot: "$bookings.timeSlot",
              status: "$bookings.status"
            }
          }
        }
      },
      {
        // Lookup nurse details
        $lookup: {
          from: "nurses", // Make sure this matches your Nurse collection name
          localField: "_id",
          foreignField: "_id",
          as: "nurse"
        }
      },
      {
        // Unwind nurse array (should be single document)
        $unwind: "$nurse"
      },
      {
        // Project the final structure
        $project: {
          nurseId: "$_id",
          fullName: "$nurse.profile.fullName",
          image: "$nurse.profile.image",
          bookings: "$bookings"
        }
      },
      {
        // Sort by nurse name for consistent ordering
        $sort: { fullName: 1 }
      }
    ]);
    console.log(nurseCalendars);
    res.render("nurseCalendar", { nurseCalendars });
  } catch (error) {
    console.error("Error fetching nurse calendars:", error);
    res.status(500).send("Error fetching nurse calendars");
  }
};