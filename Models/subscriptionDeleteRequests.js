const mongoose = require("mongoose");

const subscriptionDeleteRequestSchema = new mongoose.Schema({
  subscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "UserSubscription",required: true},
  packageName: { type: String }, 
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  requestedAt: { type: Date, default: Date.now },
  approvedAt: { type: Date },
  rejectedAt: { type: Date },
  reasonForRejection:{type:String,required:false}
} ,{ timestamps: true });


module.exports = mongoose.model("SubscriptionDeleteRequest", subscriptionDeleteRequestSchema);
