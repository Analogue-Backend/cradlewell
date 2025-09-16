const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema({
    generalInfo: { type: String, required: false, default: "General Information" },
    aboutUs: { type: String, required: false, default: "About Us" },
    exchangePolicy: { type: String, required: false, default: "Exchange Policy" },
    termsAndConditions: { type: String, required: false, default: "Terms and Conditions" },
    refundPolicy: { type: String, required: false, default: "Refund Policies" },
    cancellationPolicy: { type: String, required: false, default: "Cancellation policies" },
    emailSupport: {type: String, required: false, default: "contact@admin.com"},
    contactSupport: {type: String, required: false, default: "9988774455"},
    emergencyHotline: {type: String, required: false, default: "9988774455"},
    cgst: { type: String, required: false, default: "0" },
    sgst: { type: String, required: false, default: "0" },
    foodPlatformFee: { type: String, required: false, default: "0" },
    groceryPlatformFee: { type: String, required: false, default: "0" },
    ecommercePlatformFee: { type: String, required: false, default: "0" },
    foodDeliveryCharge: { type: String, required: false, default: "0" },
    groceryDeliveryCharge: { type: String, required: false, default: "0" },
    ecommerceDeliveryCharge: { type: String, required: false, default: "0" },
    rating: { type: Number, required: false, default: "4" },
}, { timestamps: true }
);

const settings = mongoose.model("settings", settingsSchema);

module.exports = settings;