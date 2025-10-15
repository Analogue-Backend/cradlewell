const mongoose = require("mongoose");

const nurseSchema = new mongoose.Schema({
  phoneNumber: { type: String, unique: true, required: true },
  otp: { type: String },
  isVerified: { type: Boolean, default: false },
  isApproved: { type: Boolean, default: false },
  formattedNurseId: { type: String },
  profile: {
    image: { type: String },
    fullName: { type: String },
    email: { type: String,unique:true ,sparse:true},
    aadhaarNumber: { type: String },
    gender: { type: String, enum: ['Male', 'Female', 'Other'] },
    dob: { type: String },
    qualification: { type: String },
    specialization: { type: String },
    experience: { type: String },
    preferredWorkingHours: { type: String },
    shift:{type:String},
    time:{ type: String},
    address: { type: String },
    document: [{ type: String }],
   isProfileSubmitted: { type: Boolean, default: false },
  },
  status:{type : String ,enum :["Active","Inactive","Freeze" ,"Assigned"],default:"Inactive"},
  averageRating:{type : String},
  fcmToken: { type: String },
  fcmTokenType: { type: String },
}, { timestamps: true });

module.exports = mongoose.model("Nurse", nurseSchema);
