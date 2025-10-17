const mongoose = require("mongoose");

const leaveRequestSchema = new mongoose.Schema({
  nurseId: { type: mongoose.Schema.Types.ObjectId, ref: "Nurse", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  fullName: { type: String },
  timeSlot: String,
  slotAssignmentId: { type: mongoose.Schema.Types.ObjectId, ref: "SlotAssignment" },
  dateId: { type: mongoose.Schema.Types.ObjectId, required: true },
  date: { type: String, required: true },
  reason: { type: String },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "null" },
  type: { type: String, enum: ["casual", "sick"] },
  reasonForRejection: { type: String, required: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("LeaveRequest", leaveRequestSchema);
