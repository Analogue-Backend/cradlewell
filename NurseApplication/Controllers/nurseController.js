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

    const nurse = await NurseModel.findById(nurseId);
    if (!nurse) return res.status(404).json({ message: "Nurse not found" })
    const validations = [
      validation.requiredFeilds({ fullName, aadhaarNumber, gender, dob, qualification, specialization, experience, preferredWorkingHours, address, time }),
      validation.validEmail(email),
      validation.validateName(fullName),
      validation.validateDOB(dob),
      validation.validateAddress(address),
      validation.isValidAadhaarOrPanCard(aadhaarNumber)

    ];
    for (const error of validations) {
      if (error) return res.status(400).json({ message: error });
    }

    let imagePath;
    const image = req?.files?.image;
    console.log(image);

    if (!image) {
      return res.status(400).json({ message: "Image is required" });
    }
    if (image) {
      imagePath = await handleFileUpload(image, "nurseProfiles");
      if (!imagePath) {
        return res.status(400).json({ message: "Error uploading image" })
      }
    }

    let documentPaths = [];
    const documents = req?.files?.document;
    if (!documents || (Array.isArray(documents) && documents.length === 0)) {
      return res.status(400).json({ message: "Document is required" });
    }
    const documentArray = Array.isArray(documents) ? documents : [documents];
    for (const doc of documentArray) {
      const path = await handleFileUpload(doc, "nurseDocuments");
      if (!path) {
        return res.status(500).json({ message: "Error uploading document" });
      }
      documentPaths.push(path);
    }

     let timeArray = time;
    if (typeof time === 'string') {
      try {
        timeArray = JSON.parse(time);
      } catch (e) {
        timeArray = [time]; // Fallback to array with single value
      }
    }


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
      time:timeArray,
      document: documentPaths
    };
    await nurse.save();
    res.json({ message: "Your Deatils are Submitted" })
  } catch (error) {
    console.log("Error creating nurseProfile", error);
    res.status(500).json({ message: "Error creating Profile" });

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
  


    const file = req.files ? req.files.image : null;
    console.log("file",file)
   
    const document = req.files ? req.files.document : null;

    const nurse = await NurseModel.findById(nurseId);
    if (!nurse) return res.status(404).json({ message: "Nurse not found" });

    const validations = [
      validation.requiredFeilds({ fullName, aadhaarNumber, gender, dob, qualification, specialization, experience, preferredWorkingHours, address, document, time }),
      validation.validEmail(email),
      validation.validateName(fullName),
      validation.validateDOB(dob),
      validation.validateAddress(address),
    ];
    for (const error of validations) {
      if (error) return res.status(400).json({ message: error });
    }

    let imagePath = nurse.profile.image;
    console.log("file",file)
    if (file) {
      imagePath = await updateFileUpload(file, "nurseProfiles");
    }
    console.log("imagePath",imagePath);
     if (!file) {
      return res.status(400).json({ message: "Image is required" });
    }
    let documentPaths = nurse.profile.document;
    if (document) {
      documentPaths = await updateFileUpload(document, "nurseDocuments");
    }
    console.log(imagePath)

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
      time,
      document: documentPaths,
    };

    await nurse.save();
    console.log(nurse);
    res.status(200).json({ message: "Profile updated successfully" });
  } catch (error) {
    console.error("Error updating nurse profile:", error);
    res.status(500).json({ message: "Error updating profile" });
  }
};

exports.getNurseDocuments = async (req, res) => {
  try {
    const nurseId = req.nurseId;
    const nurse = await NurseModel.findById(nurseId);
    console.log(nurse)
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
