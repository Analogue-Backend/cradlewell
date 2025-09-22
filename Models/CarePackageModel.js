const mongoose = require('mongoose');

const carePackageSchema = new mongoose.Schema({
  pic: String,
  name: String,
  price: Number,
  originalPrice: Number,
  duration: String,
  days:Number,
  description: String,
  timeSlots: [String],
  features: [String],
    yogaEnabled: {
    type: Boolean,
    default: false,
  },
  isEnabled:{ type: Boolean, default: true },
  videoConsultationCount:{type: String }
});

module.exports = mongoose.model('CarePackage', carePackageSchema);
