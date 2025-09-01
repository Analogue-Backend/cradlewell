const { handleFileUpload, updateFileUpload } = require("../../middlewares/auth");
const Baby = require("../../Models/BabyModel");
const User = require("../../Models/UserModel")
const ReviewTag = require("../../Models/reviewTag");
const validation = require("../../middlewares/validation");
const UserSubscription = require("../../Models/UserSubscriptionModel")

exports.addBaby = async (req, res) => {
  try {

    const userId = req.userId;
    let {
      name,
      dob,
      age,
      aadharNumber,
      gender,
      birthWeight,
      birthWeightUnit,
      height,
      heightUnit,
      headCircumference,
      headCircumferenceUnit,
      feeding,
      vaccine,
      healthStatus,
      hasMedicalHistory,
      note,
    } = req.body;

//     if (healthStatus && !Array.isArray(healthStatus)) {
//      healthStatus = healthStatus.replace(/([a-zA-Z]+)/g, '"$1"');
//     }
//     if (healthStatus && typeof healthStatus === "string") {
//     try {
//         healthStatus = JSON.parse(healthStatus); 
//     } catch (e) {
//         return res.status(400).json({ message: "Invalid healthStatus format" });
//     }
// }
        
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    //validations
    const validations = [
      validation.requiredFeilds({
        name,
        dob,
        age,
        gender,
        birthWeight,
        birthWeightUnit,
        height,
        heightUnit,
        headCircumference,
        headCircumferenceUnit,
        feeding,
        vaccine,
        healthStatus,
        hasMedicalHistory,
      }),
      validation.validateName(name, 2, 50),
      validation.validateDOB(dob),
      validation.validateVaccine(vaccine),
      validation.isNumber(age, 0, 20, "Age"),
      aadharNumber ? validation.isValidAadhaar(aadharNumber) : null,
      validation.isIn(gender, ["Male", "Female", "Other"]),
      validation.isNumber(birthWeight, 0.1, 10, "Birth Weight"),
      validation.isIn(birthWeightUnit, ["kg", "lb"]),
      validation.isNumber(height, 20, 100, "Height"),
      validation.isIn(heightUnit, ["cm", "ft"]),
      validation.isNumber(headCircumference, 10, 60, "Head Circumference"),
      validation.isIn(headCircumferenceUnit, ["cm"]),
      validation.isIn(feeding, ["Breastfeeding", "Formula", "Mixed"]),
      validation.validateString(vaccine, 1, 50),
      // Array.isArray(healthStatus)
      //   ? healthStatus.every(h =>
      //     [
      //       "Full-term healthy baby",
      //       "Preterm healthy baby",
      //       "Low birth weight baby",
      //       "Normal birth weight baby",
      //       "Preterm baby",
      //       "Other"
      //     ].includes(h)
      //   )
      //     ? null
      //     : "Invalid health status"
      //   : "Health status must be an array",

      validation.isBoolean(hasMedicalHistory),
      note ? validation.validateString(note, 0, 500) : null,
    ];


    for (const error of validations) {
      if (error) {
        console.log("Validation error:", error);
        return res.status(400).json({ message: error });
      }
    }

    let medicalHistoryFilePaths = [];
    if (hasMedicalHistory === "true" || hasMedicalHistory === true) {
      const files = req.files?.medicalHistoryFiles;
      if (!files) {
        return res.status(400).json({ message: "Medical history files are required" });
      }

      const fileArray = Array.isArray(files) ? files : [files];
      for (const file of fileArray) {
        if (!["image/png", "image/jpeg", "application/pdf"].includes(file.mimetype)) {
          return res.status(400).json({ message: "Only PNG, JPG, PDF files are allowed" });
        }
        if (file.size > 1 * 1024 * 1024) { // 1 MB limit
          return res.status(400).json({ message: "File size must be less than 1MB" });
        }

        const savedPath = await handleFileUpload(file, "medical-history");
        if (savedPath) medicalHistoryFilePaths.push(savedPath);
      }
    }

    const newBaby = new Baby({
      userId,
      name,
      dob,
      age,
      aadharNumber,
      gender,
      birthWeight,
      birthWeightUnit,
      height,
      heightUnit,
      headCircumference,
      headCircumferenceUnit,
      feeding,
      vaccine,
      healthStatus,
      hasMedicalHistory,
      medicalHistoryFiles: medicalHistoryFilePaths,
      note,
    });

    await newBaby.save();

    res.status(200).json({
      message: "Baby added successfully",
      
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to add baby", error: error.message });
  }
};



exports.getUserBabies = async (req, res) => {
  try {
    const babies = await Baby.find({ userId: req.userId });

    if (!babies || babies.length === 0) {
      return res.status(404).json({
        message: "No baby found",
      });
    }

    // Fetch subscription info for each baby
   const babiesWithPackageInfo = await Promise.all(
  babies.map(async (baby) => {
    const subscription = await UserSubscription.findOne({
      babyId: baby._id,
      paymentStatus: "paid"
    }).sort({ createdAt: -1 });

    const babyData = baby.toObject();

    // If subscription found, add package name and subId
    if (subscription) {
      babyData.subscribedPackageName = subscription.packageName;
      babyData.subscriptionId = subscription._id; // ✅ add subId here
    }

    return babyData;
  })
);

    return res.status(200).json({ babies: babiesWithPackageInfo });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch babies",
      error: error.message,
    });
  }
};




exports.getBabyById = async (req, res) => {
  try {
    const babyId = req.params.id;
    const baby = await Baby.findOne({ _id: babyId, userId: req.userId });

    if (!baby) {
      return res.status(404).json({ message: "Baby not found" });
    }

    res.status(200).json({ baby });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch baby",
      error: error.message,
    });
  }
};

exports.editBaby = async (req, res) => {
  try {
    const babyId = req.params.id;
    const userId = req.userId;

    const baby = await Baby.findById(babyId);

    if (!baby || baby.userId.toString() !== req.userId.toString()) {

      return res.status(403).json({ message: "Unauthorized or Baby not found" });
    }

    // Step 2: Update fields
    const updatedData = {
      name: req.body.name,
      dob: req.body.dob,
      age: req.body.age,
      gender: req.body.gender,
      birthWeight: req.body.birthWeight,
      birthWeightUnit : req.body.birthWeightUnit,
      height: req.body.height,
      heightUnit : req.body.heightUnit,
      headCircumference: req.body.headCircumference,
      headCircumferenceUnit : req.body.headCircumferenceUnit,
      feeding: req.body.feeding,
      vaccine: req.body.vaccine,
      healthStatus: req.body.healthStatus,
      hasMedicalHistory: req.body.hasMedicalHistory,
      medicalHistoryFiles: req.body.medicalHistoryFiles,
      note: req.body.note
    };

    const updatedBaby = await Baby.findByIdAndUpdate(babyId, { $set: updatedData }, { new: true });

    res.status(200).json({ message: "Baby updated successfully", baby: updatedBaby });
  } catch (error) {
    res.status(500).json({ message: "Failed to update baby", error: error.message });
  }
};



exports.deleteBaby = async (req, res) => {
  try {

    const babyId = req.params.id;

    const baby = await Baby.findOneAndDelete({ _id: babyId, userId: req.userId });

    if (!baby) {
      return res.status(404).json({ message: "Baby not found" });
    }

    res.status(200).json({ message: "Baby deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete baby", error: error.message });
  }
};

exports.getAllReviewTags = async (req, res) => {
  try {
    const tags = await ReviewTag.find().sort({ createdAt: -1 });

    if (tags.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No review tags available',
        data: []
      });
    }

    return res.status(200).json({
      message: 'Review tags fetched successfully',
      data: tags
    });
  } catch (err) {
    console.error('Error fetching review tags:', err);
    return res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};






