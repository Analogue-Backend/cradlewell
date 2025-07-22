const mongoose = require("mongoose");

const slotAssignmentSchema = new mongoose.Schema({
  subscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "Subscription" },
   subscriptionName: String,
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  userName:{type: String},
  babyId: { type: mongoose.Schema.Types.ObjectId, ref: "Baby" },
  babyName:{type: String},
  timeSlot: { type: String },
  dateRange: {
    start: { type: Date },
    end: { type: Date }
  },
  primaryNurse: { type: mongoose.Schema.Types.ObjectId, ref: "Nurse", required: true },
  primaryNurseName:{type:String},

  backupNurse: { type: mongoose.Schema.Types.ObjectId, ref: "Nurse" },
  backupNurseName:{type:String},
 
}, { timestamps: true });

module.exports = mongoose.model("SlotAssignment", slotAssignmentSchema);
