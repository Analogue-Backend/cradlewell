const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema({
  nurseId: { type: mongoose.Schema.Types.ObjectId, ref: "Nurse", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  bookings: [
    {
      date: { type: Date, required: true },
      timeSlot: { type: String, required: true },
      status: { type: String, enum: ["booked", "sick-leave", "casual-leave","paused"], default: "booked" }
    }
  ]
}, { timestamps: true });

const Booking = mongoose.model("Booking", bookingSchema);

module.exports = Booking;
