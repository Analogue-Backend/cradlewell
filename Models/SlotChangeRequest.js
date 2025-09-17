const mongoose = require("mongoose");

const slotChangeRequestSchema = new mongoose.Schema({
  subscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "UserSubscription", required: true },
  packageName: { type: String },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  oldTimeSlot: { type: String, required: true },
  newTimeSlot: { type: String, required: true },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  createdAt: { type: Date, default: Date.now },
<<<<<<< HEAD
  approvedAt: { type: Date },
  requestId:{type:String,required:true}
=======
  approvedAt: { type: Date }
  
>>>>>>> 739ebd42995f134289ecd2536e89c62dc40af7f9
});

module.exports = mongoose.model("SlotChangeRequest", slotChangeRequestSchema);
