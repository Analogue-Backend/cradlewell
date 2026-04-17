const BabyModel = require("../../Models/BabyModel");
const CarePackages = require("../../Models/CarePackageModel");
const HomeBanners = require("../../Models/HomeBanners");
const User = require("../../Models/UserModel")
const validation = require("../../middlewares/validation")


exports.upsertProfile = async (req, res) => {

    try {
        const userId = req.userId;
        const {
            fullName,
            emergencyContactNumber,
            aadharCardPanCard,
            address,
            email,
            latitude,
            longitude,
        } = req.body;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const existingEmail = await User.findOne({
            "profile.email": email,
            _id: { $ne: userId }
        });
        if (existingEmail) {
            return res.status(400).json({ message: "Email already exists" });
        }
        if (user.phoneNumber === emergencyContactNumber) {
            return res.status(400).json({
                message: "Emergency contact number cannot be the same as your registered phone number",
            });
        }

        const validations = [
            validation.requiredFeilds({ fullName, emergencyContactNumber, aadharCardPanCard, address, email }),
            validation.isValidPhoneNumber(emergencyContactNumber),
            // validation.isValidAadhaarOrPanCard(aadharCardPanCard),
            validation.validEmail(email),
            validation.validateName(fullName),
            validation.validateAddress(address),
        ];
        for (const error of validations) {
            if (error) return res.status(400).json({ message: error });
        }
        user.profile = {
            ...user.profile,
            fullName,
            emergencyContactNumber,
            aadharCardPanCard,
            kycStatus: user.profile.kycStatus,
            isProfileSubmitted: true,
            address,
            email,
            latitude,
            longitude,
        };

        await user.save();

        return res.json({
            message: user.profile && user.profile.isProfileSubmitted
                ? "Profile updated successfully"
                : "Profile created successfully",
            profile: user.profile,
        });
    } catch (error) {
        console.error("Error in upsertProfile:", error);
        return res.status(500).json({ message: "Error creating/updating profile" });
    }
};


exports.getUserProfile = async (req, res) => {
    try {
        const userId = req.userId;
        const user = await User.findById(userId);

        if (!user)
            return res.status(404).json({ message: "User not found" });

        const babiesCount = await BabyModel.countDocuments({ userId });

        return res.status(200).json({
            profile: user.profile,
            phoneNumber: user.phoneNumber,
            babiesCount,
        });
    } catch (error) {
        console.error("Error in getUserProfile:", error);
        res.status(500).json({ message: "Error fetching profile" });
    }
};


exports.checkKycVerificationStatus = async (req, res) => {
    try {
        const userId = req.userId;
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (user.profile.kycStatus === "accepted") {
            return res.status(200).json({ message: "Your KYC is Verified" });
        } else
            return res.status(200).json({ message: `Your KYC is ${user.profile.kycStatus}` });

    } catch (error) {
        console.error("checkKycVerificationStatus Error:", error);
        res.status(500).json({ message: "Error fetching profile" });
    }
};


exports.getAllCarePackages = async (req, res) => {
    try {
        const userId = req.userId;
        const user = await User.findById(userId);
        if (!user)
            return res.status(404).json({ message: "User not found" });
        const packages = await CarePackages.find({ isEnabled: true });
        res.status(200).json(packages);

    } catch (error) {
        res.status(500).json({ message: "Error fetching packages", error: error.message });

    }
};


exports.getCarePackageSlots = async (req, res) => {
    try {
        const packageId = req.params.id;
        const carePackage = await CarePackages.findById(packageId, 'name timeSlots durations');

        if (!carePackage) {
            return res.status(404).json({ message: "Care Package not found" });
        }

        // Collect time slots from durations[] array (new model) or flat timeSlots (legacy)
        const allTimeSlots = carePackage.durations?.length
            ? [...new Set(carePackage.durations.flatMap(d => d.timeSlots || []))]
            : (carePackage.timeSlots || []);

        res.status(200).json({
            packageId: carePackage._id,
            name: carePackage.name,
            timeSlots: allTimeSlots,
            durations: carePackage.durations || [],
        });

    } catch (error) {
        console.error("Error fetching care package slots:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};


exports.setKycSlot = async (req, res) => {
    try {
        const userId = req.userId;
        const { kycVerificationDate, kycTimeSlot } = req.body;

        if (!kycVerificationDate || !kycTimeSlot) {
            return res.status(400).json({ success: false, message: "Date and slot required" });
        }
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ success: false, message: "User not found" });
        if (user.profile.kycStatus === "accepted") {
            return res.status(400).json({ message: "KYC is already verified" });
        }
        user.profile.kycVerificationDate = new Date(kycVerificationDate);
        user.profile.kycTimeSlot = kycTimeSlot;
        user.profile.kycStatus = "requested";
        await user.save();

        res.status(200).json({ success: true, message: "Your KYC Under Verification " });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};

exports.getHomeBanners = async (req, res) => {
    try {
        const userId = req.userId;
        const user = await User.findById(userId);
        if (!user)
            return res.status(404).json({ message: "User not found" });
        const banners = await HomeBanners.find({ isActive: true }).sort({ createdAt: -1 });
           // Explicitly handle no banners
        if (!banners || banners.length === 0) {
            return res.status(200).json([]);
        }

        res.status(200).json(banners);
    } catch (error) {
        console.error("Error fetching home banners:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};






