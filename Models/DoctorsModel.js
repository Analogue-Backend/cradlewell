const mongoose = require("mongoose");

const doctorsSchema = new mongoose.Schema({
  doctorName: { type: String, required: true },
  doctorImage: { type: String, required: true },
  specialization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Specialization",
    required: false
  },
  experience: { type: String, required: true },
  isActive: { type: Boolean, default: true }
});

module.exports = mongoose.model("Doctors", doctorsSchema);
