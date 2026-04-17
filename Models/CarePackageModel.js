const mongoose = require('mongoose');

const durationBlockSchema = new mongoose.Schema({
  duration: String,
  perDayPrice: String,
  timeSlots: [String],
}, { _id: false });

const carePackageSchema = new mongoose.Schema({
  pic: String,
  name: String,
  shift: { type: String, enum: ['Day Shift', 'Night Shift', ''], default: '' },
  minDays: Number,
  days: Number,
  description: String,
  durations: [durationBlockSchema],
  features: [String],
  yogaEnabled: {
    type: Boolean,
    default: false,
  },
  isEnabled: { type: Boolean, default: true },
  videoConsultationCount: { type: String },
  specializations: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Specialization',
    },
  ],
  pauseCount: { type: String },
});

module.exports = mongoose.model('CarePackage', carePackageSchema);
