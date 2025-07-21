
const Baby = require("../../Models/BabyModel");
const User = require("../../Models/UserModel")

exports.addBaby = async (req, res) => {
  try {
    const  userId = req.userId;
    const {
      name,
      dob,
      age,
      gender,
      birthWeight,
      height,
      headCircumference,
      feeding,
      vaccine,
      healthStatus,
      hasMedicalHistory,
      medicalHistoryFiles,
      note,
    } = req.body;
       const user = await User.findById(userId);
        if (!user)
            return res.status(404).json({ message: "User not found" });

    const newBaby = new Baby({
      userId: req.userId,
      name,
      dob,
      age,
      gender,
      birthWeight,
      height,
      headCircumference,
      feeding,
      vaccine,
      healthStatus,
      hasMedicalHistory,
      medicalHistoryFiles,
      note,
    });

    await newBaby.save();
    res.status(200).json({ message: "Baby added successfully", baby: newBaby });
  } catch (error) {
    res.status(500).json({ message: "Failed to add baby", error: error.message });
  }
};

exports.getUserBabies = async (req, res) => {
  try {
    const babies = await Baby.find({ userId: req.userId });

    res.status(200).json({ babies });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch babies",
      error: error.message,
    });
  }
};


exports.getBabyById = async (req, res) => {
  try {
    const babyId = req.params.id;

    // Ensure the baby belongs to the logged-in user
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
     const  userId = req.userId;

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
      height: req.body.height,
      headCircumference: req.body.headCircumference,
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
      return res.status(404).json({ message: "Baby not found or unauthorized" });
    }

    res.status(200).json({ message: "Baby deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete baby", error: error.message });
  }
};



