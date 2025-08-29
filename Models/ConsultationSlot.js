const mongoose = require("mongoose");

const slotSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true
  },
  slots: [
    {
      startTime: { type: String }, 
    //   isBooked: { type: Boolean, default: false } 
    }
  ]
});

module.exports = mongoose.model("ConsultationSlot", slotSchema);
