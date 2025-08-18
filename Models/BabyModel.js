const mongoose = require("mongoose");

const babySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true },
  dob: { type: Date, required: true },
  age: { type: Number, required: true },

  aadharNumber: { type: String },

  gender: { type: String, enum: ["Male", "Female", "Other"], required: true },

  birthWeight: { type: Number, required: true },
  birthWeightUnit: { type: String, enum: ["kg", "lb"], required: true },

  height: { type: Number, required: true },
  heightUnit: { type: String, enum: ["cm", "ft"], required: true },

  headCircumference: { type: Number, required: true },
  headCircumferenceUnit: { type: String, enum: ["cm"], default: "cm" },

  feeding: { type: String, enum: ["Breastfeeding", "Formula", "Mixed"] },
  vaccine: { type: String },
  healthStatus: [{
    type: String,
    enum: [
      "Full-term healthy baby",
      "Preterm healthy baby",
      "Low birth weight baby",
      "Normal birth weight baby",
      "Preterm baby",
      "Other"
    ]
  }],

  hasMedicalHistory: { type: Boolean, default: false },
  medicalHistoryFiles: [String],
  note: { type: String, maxlength: 500 }
}, { timestamps: true });

module.exports = mongoose.model("Baby", babySchema);
