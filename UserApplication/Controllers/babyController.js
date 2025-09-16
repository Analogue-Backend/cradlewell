const { handleFileUpload, updateFileUpload,deleteFile } = require("../../middlewares/auth");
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
    console.log(hasMedicalHistory)

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    //validations
    const validations = [
      validation.requiredFeilds({ name, dob, age, gender, birthWeight, birthWeightUnit, height, heightUnit, headCircumference, headCircumferenceUnit, feeding, vaccine, healthStatus, hasMedicalHistory }),
      validation.validateName(name, 2, 50),
      validation.validateDOB(dob),
      validation.validateVaccine(vaccine),
      validation.isNumber(age, 0, 20, "Age"),
      // aadharNumber ? validation.isValidAadhaar(aadharNumber) : null,
      validation.isIn(gender, ["Male", "Female", "Other"]),
      validation.isIn(birthWeightUnit, ["kg", "lb"]),
      validation.isIn(heightUnit, ["cm", "ft"]),
      validation.isIn(headCircumferenceUnit, ["cm"]),
      // Unit-based numeric validation
      birthWeightUnit === "kg"
        ? validation.isNumber(birthWeight, 0.1, 10, "Birth Weight (kg)")
        : birthWeightUnit === "lb"
          ? validation.isNumber(birthWeight, 0.2, 22, "Birth Weight (lb)")
          : "Invalid birth weight unit",
      heightUnit === "cm"
        ? validation.isNumber(height, 20, 100, "Height (cm)")
        : heightUnit === "ft"
          ? validation.isNumber(height, 0.7, 3.3, "Height (ft)")
          : "Invalid height unit",
      validation.isNumber(headCircumference, 10, 60, "Head Circumference (cm)"),
      validation.isIn(feeding, ["Breastfeeding", "Formula", "Mixed"]),
      validation.validateString(vaccine, 1, 50),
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
      console.log("Files received:", files);
      console.log(req.files);
      if (!files) {
        return res.status(400).json({ message: "Medical history files are required" });
      }
      console.log(files);

      const fileArray = Array.isArray(files) ? files : [files];

      for (const file of fileArray) {
        if (!["image/png", "image/jpeg", "application/pdf"].includes(file.mimetype)) {
          return res.status(400).json({ message: "Only PNG, JPG, PDF files are allowed" });
        }

        const savedPath = await handleFileUpload(file, "medical-history");
        if (savedPath) {
          medicalHistoryFilePaths.push(savedPath);
        }
      }


      user.profile.medicalHistoryFiles = medicalHistoryFilePaths;
    }

    console.log(medicalHistoryFilePaths);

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
        count: 0,
      });
    }
    const babiesWithPackageInfo = await Promise.all(
      babies.map(async (baby) => {
        const subscription = await UserSubscription.findOne({
          babyId: baby._id,
          paymentStatus: "paid",
        }).sort({ createdAt: -1 })
          .populate("carePackageId", "pic name");

        const babyData = baby.toObject();
        if (subscription) {
          babyData.subscribedPackageName = subscription.packageName;
          babyData.subscriptionId = subscription._id;
          babyData.packageId = subscription.carePackageId._id;
          babyData.packagePic = subscription.carePackageId.pic;
        }
        return babyData;
      })
    );

    return res.status(200).json({
      count: babiesWithPackageInfo.length,
      babies: babiesWithPackageInfo,
    });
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
    if (!baby || baby.userId.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Unauthorized or Baby not found" });
    }

    const updatedData = {
      name: req.body.name,
      dob: req.body.dob,
      age: req.body.age,
      gender: req.body.gender,
      birthWeight: req.body.birthWeight,
      birthWeightUnit: req.body.birthWeightUnit,
      height: req.body.height,
      heightUnit: req.body.heightUnit,
      headCircumference: req.body.headCircumference,
      headCircumferenceUnit: req.body.headCircumferenceUnit,
      feeding: req.body.feeding,
      vaccine: req.body.vaccine,
      healthStatus: req.body.healthStatus,
      hasMedicalHistory: req.body.hasMedicalHistory,
      note: req.body.note
    };

    // console.log("Incoming body:", req.body);

    // --- Handle medical history files ---
    let existingFilePaths = [];

    // Files that should be kept (frontend sends them back)
    if (req.body.medicalHistoryFiles) {
      existingFilePaths = Array.isArray(req.body.medicalHistoryFiles)
        ? req.body.medicalHistoryFiles
        : req.body.medicalHistoryFiles.split(",").map(f => f.trim());
    }

    // Handle deleted files
    if (req.body.deletedMedicalHistoryFiles) {
      const deletedFiles = Array.isArray(req.body.deletedMedicalHistoryFiles)
        ? req.body.deletedMedicalHistoryFiles
        : req.body.deletedMedicalHistoryFiles.split(",").map(f => f.trim());

      for (const filePath of deletedFiles) {
        await deleteFile(filePath); // remove from disk
      }

      // Also remove deleted files from DB copy
      existingFilePaths = existingFilePaths.filter(
        file => !deletedFiles.includes(file)
      );
    }

    // Process new uploads
    let uploadedFilePaths = [];
    if (req.files?.medicalHistoryFiles) {
      console.log("Files received for update:", req.files);

      const files = Array.isArray(req.files.medicalHistoryFiles)
        ? req.files.medicalHistoryFiles
        : [req.files.medicalHistoryFiles];

      for (const file of files) {
        if (!["image/png", "image/jpeg", "application/pdf"].includes(file.mimetype)) {
          return res.status(400).json({ message: "Only PNG, JPG, PDF files are allowed" });
        }
        const savedPath = await updateFileUpload(file, "medical-history");
        if (savedPath) uploadedFilePaths.push(savedPath);
      }
    }

   
    updatedData.medicalHistoryFiles = [
      ...existingFilePaths,
      ...uploadedFilePaths
    ];

    // console.log("Final updatedData:", updatedData);

    const updatedBaby = await Baby.findByIdAndUpdate(
      babyId,
      { $set: updatedData },
      { new: true }
    );

    res.status(200).json({
      message: "Baby updated successfully",
      baby: updatedBaby
    });
  } catch (error) {
    console.error("Error in editBaby:", error);
    res.status(500).json({
      message: "Failed to update baby",
      error: error.message
    });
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






