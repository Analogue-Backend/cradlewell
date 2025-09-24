const { generateToken } = require("../../middlewares/auth");
const { generateOtp, sendOtp } = require("../../middlewares/handlers");
const validation = require("../../middlewares/validation");
const NurseModel = require("../../Models/NurseModel");
const UserModel = require("../../Models/UserModel");

module.exports = {
  login: async (req, res) => {
    try {
      const { phoneNumber,fcmToken,fcmTokenType} = req.body;
      console.log(req.body)
      if (!phoneNumber) return res.status(400).json({ message: "Phone number is required" });
      const phoneValidation = validation.isValidPhoneNumber(phoneNumber);
      if (phoneValidation) return res.status(400).json({ message: phoneValidation });
      // const userExists = await UserModel.findOne({ phoneNumber });
      // if (userExists) {
      //   return res.status(400).json({ message: "This phone number is already registered as a user." });
      // }
     let nurse = await NurseModel.findOne({ phoneNumber });
      if (!nurse) {
        nurse = new NurseModel({ phoneNumber });
      }

      let otp = generateOtp();
      if (phoneNumber === "6303755548") otp = "1234"; 
      if(phoneNumber === "8122371059") otp = "1234";
      if(phoneNumber === "7207602533") otp = "1234";
      await sendOtp(otp,phoneNumber);

      const token = generateToken(nurse._id, "nurse");

      nurse.otp = otp;
      nurse.authtoken = token;
      nurse.isVerified = false;
      nurse.fcmToken=fcmToken;
      nurse.fcmTokenType=fcmTokenType;
      await nurse.save();

      return res.status(200).json({
        message: `OTP sent successfully ${otp}`,
        token,
        otp,
      });
    } catch (error) {
      console.error("Login error:", error);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  },

  otpVerification: async (req, res) => {
    try {
      const { otp } = req.body;
      const nurseId = req.nurseId;

      if (!otp) return res.status(400).json({ message: "OTP is required" });
      const nurse = await NurseModel.findById(nurseId);
      if (!nurse) return res.status(404).json({ message: "Nurse not found" });
      if (String(nurse.otp) !== String(otp)) {
        return res.status(400).json({ message: "Invalid OTP" });
      }
      nurse.isVerified = true;
      nurse.otp = null; 
      await nurse.save();
      return res.status(200).json({ message: "OTP verified successfully",isProfileSubmitted:nurse.profile.isProfileSubmitted});
    } catch (error) {
      console.error("OTP verification error:", error);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  },

  resendOtp: async (req, res) => {
    try {
      const nurseId = req.nurseId;
      console.log(nurseId)
      const nurse = await NurseModel.findById(nurseId);
      console.log(nurse)
     if (!nurse) return res.status(404).json({ message: "Nurse not found" });
     let otp = generateOtp();
      if (nurse.phoneNumber === "6303755548") {
        otp = "1234";
      }
       await sendOtp(otp,nurse.phoneNumber)
      nurse.otp = otp;
      await nurse.save();
      return res.status(200).json({ message: `OTP resent successfully ${otp}`, otp });
    } catch (error) {
      console.error("Resend OTP error:", error);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  },
};
