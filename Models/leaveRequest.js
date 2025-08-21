const mongoose = require("mongoose");

const leaveRequestSchema = new mongoose.Schema({
  nurseId: { type: mongoose.Schema.Types.ObjectId, ref: "Nurse", required: true },
  userId:{type: mongoose.Schema.Types.ObjectId, ref: "User"},
  fullName:{type:String},
  timeSlot: String, 
    slotAssignmentId: { type: mongoose.Schema.Types.ObjectId, ref: "SlotAssignment" },
  dateId: { type: mongoose.Schema.Types.ObjectId, required: true }, // store SlotAssignment.dates._id
  date: { type: String, required: true }, // ✅ store actual date here
  reason: { type: String, required: true },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("LeaveRequest", leaveRequestSchema);
