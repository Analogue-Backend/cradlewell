const mongoose = require("mongoose");
const CarePackageSubscription = require("./UserSubscriptionModel");
const Baby = require("./BabyModel");

const userSchema = new mongoose.Schema({
  phoneNumber: { type: String, unique: true, required: true },
  otp: { type: String },
  profile: {
    fullName: String,
    phoneNumber: String,
    emergencyContactNumber: String,
    aadharCardPanCard: String,
    address: String,
    email: String,
    kycStatus: {
      type: String,
      enum: ["notRequested", "requested", "pending", "accepted", "rejected"],
      default: "notRequested",
    }
    ,
    isProfileSubmitted: { type: Boolean, default: false },
    kycVerificationDate: Date,
    kycTimeSlot: { type: String },
    latitude: { type: String },
    longitude: { type: String },
  },

  nurseReviews: [{
    nurseId: { type: mongoose.Schema.Types.ObjectId, ref: "Nurse" },
    reviewText: { type: String },
    reviewDate: { type: Date, default: Date.now }
  }],

  isVerified: { type: Boolean, default: false },
  fcmToken: { type: String },
  fcmTokenType: { type: String, enum: ["android", "ios"] },
  subscriptionStatus: {
    type: String,
    enum: ["inactive", "active", "assigned", "expired"],
    default: "inactive",
  },

  isActive: {
    type: Boolean,
    default: true
  },


  createdAt: { type: Date, default: Date.now },
});

userSchema.pre("findOneAndDelete", async function (next) {
  try {
    const userId = this.getQuery()._id;

    // Delete subscriptions linked to the user
    await CarePackageSubscription.deleteMany({ userId });

    // Delete babies linked to the user
    await Baby.deleteMany({ userId });

    next();
  } catch (err) {
    next(err);
  }
});

module.exports = mongoose.model("User", userSchema);
