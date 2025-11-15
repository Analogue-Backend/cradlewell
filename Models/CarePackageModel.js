const mongoose = require('mongoose');

const carePackageSchema = new mongoose.Schema({
  pic: String,
  name: String,
  // price: Number,
  // originalPrice: Number,
  duration: String,
  minDays:Number,
  days:Number,
  description: String,
  timeSlots: [String],
  features: [String],
    yogaEnabled: {
    type: Boolean,
    default: false,
  },
  perDayPrice:{type:String},
  isEnabled:{ type: Boolean, default: true },
  videoConsultationCount:{type: String },
    specializations: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Specialization",
    },
  ],
  pauseCount:{type:String},
});

module.exports = mongoose.model('CarePackage', carePackageSchema);
