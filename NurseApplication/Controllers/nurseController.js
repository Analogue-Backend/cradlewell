const { handleFileUpload, updateFileUpload, deleteFile } = require("../../middlewares/auth");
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
      shift,
    } = req.body;
    console.log("Request Body:", req.body);

    const nurse = await NurseModel.findById(nurseId);
    if (!nurse) {
      return res.status(404).json({ message: "Nurse not found" });
    }

    const existingEmail = await NurseModel.findOne({ "profile.email":email });
      if( existingEmail ){
       return res.status(404).json({ message: "Email already exists" });
      }
    let imagePath;
    const image = req?.files?.image;
    if (!image) {
      return res.status(401).json({ message: "Image is required" });
    }
    console.log("Uploading image:", image);

    imagePath = await handleFileUpload(image, "nurseProfiles");
    if (!imagePath) {
      return res.status(402).json({ message: "Error uploading image" });
    }
    console.log("Image uploaded to:", imagePath);

    // ✅ Upload documents
    let documentPaths = [];
    const documents = req?.files?.document || [];
    console.log("Uploading documents:", documents);

    if (!documents) {
      return res.status(403).json({ message: "Document is required" });
    }

    const documentArray = Array.isArray(documents) ? documents : [documents];
    const docs = await Promise.all(
      documentArray.map(async (doc) => {
        return await handleFileUpload(doc, "nurseDocuments");
      })
    );
    console.log("Documents uploaded to:", docs);

    if (!docs || docs.length === 0) {
      return res.status(412).json({ message: "Error uploading documents" });
    }

    // ✅ Assign uploaded document paths
    documentPaths = docs;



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
      time,
      shift,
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
      shift,
    } = req.body;

    // ✅ Find nurse
    const nurse = await NurseModel.findById(nurseId);
    if (!nurse) {
      return res.status(404).json({ message: "Nurse not found" });
    }

    // ✅ Upload profile image if provided
    if (req?.files?.image) {
      const imagePath = await updateFileUpload(req.files.image, "nurseProfiles");
      if (!imagePath) {
        return res.status(402).json({ message: "Error uploading image" });
      }
      nurse.profile.image = imagePath;
    }


    if (req?.files?.document) {
      const documents = Array.isArray(req.files.document)
        ? req.files.document
        : [req.files.document];

      const uploadedDocs = await Promise.all(
        documents.map(async (doc) => await handleFileUpload(doc, "nurseDocuments"))
      );
      console.log("Uploaded Docs:", uploadedDocs);

      if (!uploadedDocs || uploadedDocs.length === 0) {
        return res.status(412).json({ message: "Error uploading documents" });
      }
      nurse.profile.document = uploadedDocs;
    }

    if (fullName) nurse.profile.fullName = fullName;
    if (email) nurse.profile.email = email;
    if (aadhaarNumber) nurse.profile.aadhaarNumber = aadhaarNumber;
    if (gender) nurse.profile.gender = gender;
    if (dob) nurse.profile.dob = dob;
    if (qualification) nurse.profile.qualification = qualification;
    if (specialization) nurse.profile.specialization = specialization;
    if (experience) nurse.profile.experience = experience;
    if (preferredWorkingHours) nurse.profile.preferredWorkingHours = preferredWorkingHours;
    if (address) nurse.profile.address = address;
    if (time) nurse.profile.time = time;
    if(shift) nurse.profile.shift = shift;

    nurse.profile.isProfileSubmitted = true;

    await nurse.save();

    res.status(200).json({ message: "Profile updated successfully", profile: nurse.profile });
  } catch (error) {
    console.log("Error editing nurseProfile", error);
    res.status(500).json({ message: "Error updating Profile", error: error.message });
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
