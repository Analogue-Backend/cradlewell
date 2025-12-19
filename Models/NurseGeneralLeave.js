const mongoose = require("mongoose");

const nurseGeneralLeaveSchema = new mongoose.Schema({
  nurseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Nurse",
    required: true
  },

  fromDate: {
    type: Date,
    required: true
  },

  toDate: {
    type: Date,
    required: true
  },

  type: {
    type: String,
    enum: ["casual", "sick"],
    required: true
  },

  reason: {
    type: String
  },

  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending"
  },

  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Admin",
    default: null
  },

  rejectionReason: {
    type: String,
    default: null
  }

}, { timestamps: true });

module.exports = mongoose.model("NurseGeneralLeave", nurseGeneralLeaveSchema);
