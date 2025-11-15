const mongoose = require("mongoose");

const babySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true },
  dob: { type: Date, required: true },
  age: { type: String, required: true },
  aadharNumber: { type: String },
  gender: { type: String, enum: ["Male", "Female", "Other"], required: true },
  birthWeight: { type: Number},
  height: { type: Number},
  headCircumference: { type: String },
  feeding: { type: String },
  vaccine: { type: String },
  healthStatus: [{type: String }],
  hasMedicalHistory: { type: Boolean, default: false },
  medicalHistoryFiles: {type: [String],default: []},
  note: { type: String, maxlength: 500 }
}, { timestamps: true });

module.exports = mongoose.model("Baby", babySchema);
