const CarePackages = require("../../Models/CarePackageModel");
const User = require("../../Models/UserModel")
const validation = require("../../middlewares/validation")


exports.createProfile = async (req, res) => {
    try {
        const userId = req.userId;
        const {
            fullName,
            phoneNumber,
            emergencyContactNumber,
            aadharCardPanCard,
            address,
            email,
        } = req.body;
        const user = await User.findById(userId);
        if (!user)
            return res.status(404).json({ message: "User not found" });
       
        const validations = [
            validation.requiredFeilds({ fullName, emergencyContactNumber, aadharCardPanCard, address, email }),
            validation.isValidPhoneNumber(emergencyContactNumber),
            validation.isValidAadhaarOrPanCard(aadharCardPanCard),
            validation.validEmail(email),
            validation.validateName(fullName),
            validation.validateAddress(address),
        ];
        for (const error of validations) {
            if (error) return res.status(400).json({ message: error });
        }

        user.profile = {
            fullName,
            phoneNumber,
            emergencyContactNumber,
            aadharCardPanCard,
            isKycVerified : false,
            isProfileSubmitted :true,
            address,
            email,
        };

        await user.save();
        res.json({ message: "Your Details Are Submitted" });
    } catch (error) {
        console.error("Error in createProfile:", error);
        res.status(500).json({ message: "Error creating profile" });
    }

};

exports.getUserProfile = async (req, res) => {
    try {
        const userId = req.userId;
        const user = await User.findById(userId);
        if (!user)
            return res.status(404).json({ message: "User not found" });
        return res.status(200).json({ profile: user.profile });
    } catch (error) {
        res.status(500).json({ message: "Error fetching profile" });
    }
};

exports.checkKycVerificationStatus = async (req, res) => {
    try {
        const userId = req.userId;
        const user = await User.findById(userId);
        if (!user)
            return res.status(404).json({ message: "User not found" });
        if (!user.profile.isKycVerified)
            return res.status(200).json({ message: "Your KYC Under Verification" });
        else
            return res.status(200).json({ message: "Your KYC Is Verified" });
    } catch (error) {
        res.status(500).json({ message: "Error fetching profile" });

    }
};

exports.getAllCarePackages = async (req, res) => {
    try {
        const userId = req.userId;
        const user = await User.findById(userId);
        if (!user)
        return res.status(404).json({ message: "User not found" });
        const packages = await CarePackages.find();
        res.status(200).json(packages);

    } catch (error) {
        res.status(500).json({ message: "Error fetching packages", error: error.message });

    }
};





