const mongoose = require("mongoose");

const babySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  name: String,
  dob: Date,
  age: String,
  aadharNumber: String,
  gender: String,
  birthWeight: String,
  height: String,
  headCircumference: String,
  feeding: [String],
  vaccine: String,
  healthStatus: [String],
  hasMedicalHistory: Boolean,
  medicalHistoryFiles: [String], // optional
  note: String,
});

module.exports = mongoose.model("Baby", babySchema);
