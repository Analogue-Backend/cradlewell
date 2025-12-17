const mongoose = require('mongoose');

const timeSlotSchema = new mongoose.Schema({
  startTime: {
    type: String,
    required: true,
    match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/ // Validates time format HH:MM
  },
   specialization: {
    type: String,
    required: true
  }

});

const videoConsultationSlotSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true
  },
 
  timeSlots: [timeSlotSchema]
}, {
  timestamps: true
});

// Index for faster queries by date
videoConsultationSlotSchema.index({ date: 1 });
``
// Virtual for checking if slot is in the past
videoConsultationSlotSchema.virtual('isPast').get(function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return this.date < today;
});

module.exports = mongoose.model('VideoConsultationSlot', videoConsultationSlotSchema);