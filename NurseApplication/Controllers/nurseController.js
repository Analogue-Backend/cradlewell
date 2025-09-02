const { handleFileUpload, updateFileUpload ,deleteFile} = require("../../middlewares/auth");
const validation = require("../../middlewares/validation");
const NurseModel = require("../../Models/NurseModel");
const CarePackage = require("../../Models/CarePackageModel")

exports.createNurseProfile = async (req, res) => {
  try {
    const nurseId = req.nurseId;
    const {
      fullName,
      email,
      aadhaarNumber,
      gender,
      dob,
      qualification,
      specialization,
      experience,
      preferredWorkingHours,
      address,
      time,
    } = req.body;


    // ✅ Check nurse exists
    const nurse = await NurseModel.findById(nurseId);
    if (!nurse) {
      return res.status(404).json({ message: "Nurse not found" });
    }

    // ✅ Upload profile image
    let imagePath;
    const image = req?.files?.image;
    if (!image) {
      return res.status(401).json({ message: "Image is required" });
    }

    imagePath = await handleFileUpload(image, "nurseProfiles");
    if (!imagePath) {
      return res.status(402).json({ message: "Error uploading image" });
    }


    // ✅ Upload documents
    let documentPaths = [];
    const documents = req?.files?.document || [];
   
    if (!documents) {
      return res.status(403).json({ message: "Document is required" });
    }

    const documentArray = Array.isArray(documents) ? documents : [documents];
    const docs = await Promise.all(
      documentArray.map(async (doc) => {
        return await handleFileUpload(doc, "nurseDocuments");
      })
    );

    if (!docs || docs.length === 0) {
      return res.status(412).json({ message: "Error uploading documents" });
    }

    // ✅ Assign uploaded document paths
    documentPaths = docs;

    // ✅ Handle time input (make sure it's array)
    let timeArray = time;
    if (typeof time === "string") {
      try {
        timeArray = JSON.parse(time);
      } catch (e) {
        timeArray = [time]; // fallback if single string
      }
    }

    // ✅ Save profile details
    nurse.profile = {
      image: imagePath,
      fullName,
      email,
      aadhaarNumber,
      gender,
      dob,
      qualification,
      specialization,
      experience,
      preferredWorkingHours,
      address,
      time: timeArray,
      document: documentPaths,
       isProfileSubmitted: true,
    };


    await nurse.save();

    res.status(200).json({ message: "Your Details are Submitted" });
  } catch (error) {
    console.log("Error creating nurseProfile", error);
    res.status(500).json({ message: "Error creating Profile", error: error.message });
  }
};


exports.getTimeSlotsByDuration = async (req, res) => {
  try {
    const preferredWorkingHours = req.params.preferredWorkingHours;
    const durationValue = preferredWorkingHours;
    const packages = await CarePackage.find({ duration: durationValue });
    const timeSlots = packages.flatMap(pkg => pkg.timeSlots || []);

    res.status(200).json({
      success: true,
      timeSlots: [...new Set(timeSlots)],
    });
  } catch (error) {
    console.error("Error fetching time slots:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

exports.getNurseProfile = async (req, res) => {
  try {
    const nurseId = req.nurseId;
    const nurse = await NurseModel.findById(nurseId);
    if (!nurse) return res.status(404).json({ message: "Nurse not found" })
    return res.status(200).json({ profile: nurse.profile });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching NurseProfile' })
  }
};

exports.editNurseProfile = async (req, res) => {
  try {
    const nurseId = req.nurseId;
    const {
      fullName,
      email,
      aadhaarNumber,
      gender,
      dob,
      qualification,
      specialization,
      experience,
      preferredWorkingHours,
      address,
      time,
    } = req.body;

    // ✅ Find nurse
    const nurse = await NurseModel.findById(nurseId);
    if (!nurse) {
      return res.status(404).json({ message: "Nurse not found" });
    }

    // ✅ Validate fields (optional, if validation utils exist)
    const validations = [
      validation.requiredFeilds({
        fullName,
        aadhaarNumber,
        gender,
        dob,
        qualification,
        specialization,
        experience,
        preferredWorkingHours,
        address,
        time,
      }),
      validation.validEmail(email),
      validation.validateName(fullName),
      validation.validateDOB(dob),
      validation.validateAddress(address),
    ];
    for (const error of validations) {
      if (error) return res.status(400).json({ message: error });
    }

    // ✅ Handle profile image
    let imagePath = nurse.profile?.image || null;
    const file = req?.files?.image;
    if (file) {
      imagePath = await updateFileUpload(file, "nurseProfiles");
    }

    // ✅ Handle documents (support multiple uploads)
    let documentPaths = nurse.profile?.document || [];
    const documents = req?.files?.document || [];
    if (documents) {
      const documentArray = Array.isArray(documents) ? documents : [documents];
      const docs = await Promise.all(
        documentArray.map(async (doc) => {
          return await updateFileUpload(doc, "nurseDocuments");
        })
      );

      if (docs && docs.length > 0) {
        documentPaths = [...documentPaths, ...docs];
      }
    }

    // ✅ Handle time
    let timeArray = time;
    if (typeof time === "string") {
      try {
        timeArray = JSON.parse(time);
      } catch (e) {
        timeArray = [time]; // fallback if plain string
      }
    }

    // ✅ Update profile
    nurse.profile = {
      image: imagePath,
      fullName,
      email,
      aadhaarNumber,
      gender,
      dob,
      qualification,
      specialization,
      experience,
      preferredWorkingHours,
      address,
      time: timeArray,
      document: documentPaths,
    };

    await nurse.save();

    res.status(200).json({
      message: "Profile updated successfully",
      profile: nurse.profile,
    });
  } catch (error) {
    console.error("Error updating nurse profile:", error);
    res.status(500).json({ message: "Error updating profile", error: error.message });
  }
};


exports.getNurseDocuments = async (req, res) => {
  try {
    const nurseId = req.nurseId;
    const nurse = await NurseModel.findById(nurseId);
  
    if (!nurse) {
      return res.status(400).json({ message: "Nurse Not Found" })
    }
    return res.status(200).json({ document: nurse.profile.document })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Internal Server error" })
  }

};

exports.deleteNurseDocument = async (req, res) => {
  try {
    const nurseId = req.nurseId;
    const { documentIndex } = req.body;

    if (documentIndex === undefined || isNaN(documentIndex)) {
      return res.status(400).json({ message: "Document index is required and must be a number" });
    }

    const nurse = await NurseModel.findById(nurseId);
    if (!nurse) {
      return res.status(404).json({ message: "Nurse not found" });
    }

    if (!nurse.profile?.document || nurse.profile.document.length === 0) {
      return res.status(404).json({ message: "No documents found for this nurse" });
    }

    if (documentIndex < 0 || documentIndex >= nurse.profile.document.length) {
      return res.status(400).json({ message: "Invalid document index" });
    }

    // Get the document path to delete
    const documentPath = nurse.profile.document[documentIndex];

    // Remove from array
    nurse.profile.document.splice(documentIndex, 1);
    await nurse.save();

    try {
      await deleteFile(documentPath);
    } catch (fileErr) {
      console.error("Document removed from DB but file not deleted:", fileErr);
    }

    return res.status(200).json({
      success: true,
      message: "Document deleted successfully",
     
    });

  } catch (error) {
    console.error("Error deleting nurse document:", error);
    res.status(500).json({ message: "Error deleting document" });
  }
};
