const { handleFileUpload, deleteFile } = require("../../middlewares/auth");
const DoctorsModel = require("../../Models/DoctorsModel");
const SpecializationModel = require("../../Models/SpecilizationModel");


//  Get all doctors + specializations
exports.getAllDoctors = async (req, res) => {
  try {
    const doctors = await DoctorsModel.find().populate("specialization");
    const specializations = await SpecializationModel.find();
    const specializationCount = await SpecializationModel.countDocuments();
    
    res.render("doctors", {
      doctors,
      specializations,
      specializationCount,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (err) {
    console.log(err);
    req.flash("error", "Failed to fetch doctors");
    res.redirect("/admin/doctors");
  }
};

exports.allSpecializations = async (req, res) => {
  try {
    const specializations = await SpecializationModel.find();
    return res.render("specializations", {
      specializations,
      success: req.flash("success"),
      error: req.flash("error"),
    })
  } catch (err) {
    console.log(err);
    req.flash("error", "Failed to fetch doctors");
    res.redirect("/admin/specializations");
  }
}


//  Add Doctor
exports.addDoctor = async (req, res) => {
  try {
    const { doctorName, specialization, experience, isActive } = req.body;
    const doctorImage = req.files ? req.files.doctorImage : null;

    if (!doctorImage) {
      req.flash("error", "Doctor image is required");
      return res.redirect("/admin/doctors");
    }

    if (!doctorName || !specialization || !experience) {
      req.flash("error", "All fields are required");
      return res.redirect("/admin/doctors");
    }

    const doctorImagePath = await handleFileUpload(doctorImage, "Doctors");

    await DoctorsModel.create({
      doctorName,
      specialization,
      experience,
      isActive,
      doctorImage: doctorImagePath,
    });
console.log(doctorImage)
    req.flash("success", "Doctor added successfully");
    res.redirect("/admin/doctors");
  } catch (err) {
    console.log(err);
    req.flash("error", "Failed to add doctor");
    res.redirect("/admin/doctors");
  }
};


//  Update Doctor
exports.updateDoctor = async (req, res) => {
  try {
    const { id, doctorName, specialization, experience, isActive } = req.body;
    const doctorImage = req.files ? req.files.doctorImage : null;

    const existingDoctor = await DoctorsModel.findById(id);
    if (!existingDoctor) {
      req.flash("error", "Doctor not found");
      return res.redirect("/admin/doctors");
    }

    let updateData = { doctorName, specialization, experience, isActive };

    if (doctorImage) {
      const doctorImagePath = await handleFileUpload(doctorImage, "Doctors");
      updateData.doctorImage = doctorImagePath;

      if (existingDoctor.doctorImage) {
        await deleteFile(existingDoctor.doctorImage);
      }
    }

    await DoctorsModel.findByIdAndUpdate(id, updateData);
    req.flash("success", "Doctor updated successfully");
    res.redirect("/admin/doctors");
  } catch (err) {
    console.log(err);
    req.flash("error", "Failed to update doctor");
    res.redirect("/admin/doctors");
  }
};


//  Delete Doctor
exports.deleteDoctor = async (req, res) => {
  try {
    const { id } = req.params;
    const doctor = await DoctorsModel.findById(id);
    if (!doctor) {
      req.flash("error", "Doctor not found");
      return res.redirect("/admin/doctors");
    }

    if (doctor.doctorImage) {
      await deleteFile(doctor.doctorImage);
    }

    await DoctorsModel.findByIdAndDelete(id);
    req.flash("success", "Doctor deleted successfully");
    res.redirect("/admin/doctors");
  } catch (err) {
    console.log(err);
    req.flash("error", "Failed to delete doctor");
    res.redirect("/admin/doctors");
  }
};



// SPECIALIZATION CRUD

// ➕ Add Specialization
exports.addSpecialization = async (req, res) => {
  try {
    const { specializationName } = req.body;
    if (!specializationName) {
      req.flash("error", "Specialization name is required");
      return res.redirect("/admin/doctors");
    }

    await SpecializationModel.create({ specializationName });
    req.flash("success", "Specialization added successfully");
    res.redirect("/admin/specializations");
  } catch (err) {
    console.log(err);
    req.flash("error", "Failed to add specialization");
    res.redirect("/admin/specializations");
  }
};


//  Edit Specialization
exports.updateSpecialization = async (req, res) => {``
  try {
    const { id, specializationName } = req.body;
    await SpecializationModel.findByIdAndUpdate(id, { specializationName });
    req.flash("success", "Specialization updated successfully");
    res.redirect("/admin/specializations");
  } catch (err) {
    console.log(err);
    req.flash("error", "Failed to update specialization");
    res.redirect("/admin/doctors");
  }
};


//  Delete Specialization
exports.deleteSpecialization = async (req, res) => {
  try {
    const { id } = req.params;
    await SpecializationModel.findByIdAndDelete(id);
    req.flash("success", "Specialization deleted successfully");
    res.redirect("/admin/specializations");
  } catch (err) {
    console.log(err);
    req.flash("error", "Failed to delete specialization");
    res.redirect("/admin/specializations");
  }
};


exports.toggleDoctorStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const doctor = await DoctorsModel.findById(id);
    if (!doctor) {
      req.flash("error", "Doctor not found");
      return res.redirect("/admin/doctors");
    }

    doctor.isActive = isActive === "true" ? true : false;
    await doctor.save();

    const statusText = doctor.isActive ? "activated" : "deactivated";
    req.flash("success", `Doctor ${statusText} successfully`);
    res.redirect("/admin/doctors");
  } catch (err) {
    console.error("Error toggling doctor status:", err);
    req.flash("error", "Something went wrong while updating status");
    res.redirect("/admin/doctors");
  }
};

