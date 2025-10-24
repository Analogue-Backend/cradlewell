const mongoose = require("mongoose");

const slotChangeRequestSchema = new mongoose.Schema({
  subscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "UserSubscription", required: true },
  packageName: { type: String },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  babyId: { type: mongoose.Schema.Types.ObjectId, ref: "Baby" },

  oldTimeSlot: { type: String, required: true },
  newTimeSlot: { type: String, required: true },
  status: { type: String, enum: ["pending", "approved", "rejected","NursenotAssigned", "NurseAssigned"], default: "pending" },
  createdAt: { type: Date, default: Date.now },
  approvedAt: { type: Date },
  requestId:{type:String,required:true},
  reasonForRejection:{type:String,required:false}
});

module.exports = mongoose.model("SlotChangeRequest", slotChangeRequestSchema);
