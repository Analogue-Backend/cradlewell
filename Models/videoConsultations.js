const mongoose = require("mongoose");

const videoConsultationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor' },
  subscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "UserSubscription", required: true },
  babyId: { type: mongoose.Schema.Types.ObjectId, ref: "Baby", required: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  specializationId: { type: mongoose.Schema.Types.ObjectId, ref: "Specialization" },
  specializationName: { type: String },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctors" },
  doctorName: { type: String },
 notified: { type: Boolean, default: false }, 
  status: { type: String, enum: ["requested", "approved", "completed", "cancelled"], default: "requested" },
  zoomLink: { type: String },
  reasonForRejection:{type:String,required:false},
  reasonForCancellation:{type:String,required:false},
}, { timestamps: true });

module.exports = mongoose.model("VideoConsultation", videoConsultationSchema);
