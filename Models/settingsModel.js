const mongoose = require("mongoose");

const userSettingsSchema = new mongoose.Schema({
    generalInfo: { type: String, required: false, default: "General Information" },
    aboutUs: { type: String, required: false, default: "About Us" },
    exchangePolicy: { type: String, required: false, default: "Exchange Policy" },
    termsAndConditions: { type: String, required: false, default: "Terms and Conditions" },
    refundPolicy: { type: String, required: false, default: "Refund Policies" },
    cancellationPolicy: { type: String, required: false, default: "Cancellation policies" },
    emailSupport: {type: String, required: false, default: "contact@admin.com"},
    whatsAppNumber: {type: String, required: false, default: "9988774455"},
    contactSupport: {type: String, required: false, default: "9988774455"},
    emergencyHotline: {type: String, required: false, default: "9988774455"},
<<<<<<< HEAD
    gstAmount:{type:String,required:false},
    supportUrl:{type:String,required:false},
=======
    gstAmount:{type:String,require:false},
    supportUrl:{type:String,require:false},
>>>>>>> 9029772f6a983430ffddaddd290514e7c224277c
    userPrivacyPolicy: { type: String, required: false, default: "User Privacy Policy" },
    deleteAccountPolicy: { type: String, required: false, default: "Delete Account Policy" },
    
}, { timestamps: true }
);

const settings = mongoose.model("settings", userSettingsSchema);

module.exports = settings;