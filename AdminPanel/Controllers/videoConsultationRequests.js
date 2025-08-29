const { handleFileUpload } = require("../../middlewares/auth");
const videoConsultations = require("../../Models/videoConsultations");

exports.getAllVideoConsultationRequests = async (req, res) => {
  try {
    const consultations = await videoConsultations.find().populate('userId', 'profile.fullName email').populate('babyId', 'name');
   
    res.render('videoConsultationRequests', {
      consultations,
      success: req.flash('success'),
      error: req.flash('error')
    });
  } catch (error) {
    console.error("Error fetching video consultations:", error);
    req.flash('error', 'Failed to fetch video consultations');
    return res.redirect('/admin/dashboard');
  }
};


exports.approveVideoConsultation = async (req, res) => {
  try {
    const { zoomLink, doctorName } = req.body;
    const { id } = req.params;
    const doctorImage = req.files ? req.files.doctorImage : null;

    if (!zoomLink || !doctorName) {
      req.flash('error_msg', 'Zoom link and doctor name are required');
      return res.redirect("/admin/videoConsultationRequests");
    }

    if (!doctorImage) {
      req.flash('error_msg', 'Doctor Image is required');
      return res.redirect("/admin/videoConsultationRequests");
    }

    const doctorImagePath = await handleFileUpload(doctorImage, "DoctorImages");

    await videoConsultations.findByIdAndUpdate(id, {
      status: 'approved',
      zoomLink,
      doctorName,
      doctorImage: doctorImagePath
    });

    req.flash('success_msg', 'Video consultation approved successfully.');
    return res.redirect("/admin/videoConsultationRequests");

  } catch (error) {
    console.error('Error approving consultation:', error);
    req.flash('error_msg', 'Internal Server Error');
    return res.redirect("/admin/videoConsultationRequests");
  }
};

exports.rejectVideoConsultation = async (req, res) => {
  try {
    const { id } = req.params;

    const updated = await videoConsultations.findByIdAndUpdate(
      id,
      { status: "rejected" },
      { new: true }
    );
1
    if (!updated) {
      req.flash("error_msg", "Consultation not found");
      return res.redirect("/admin/videoConsultationRequests");
    }

    req.flash("success_msg", "Video consultation rejected successfully.");
    return res.redirect("/admin/videoConsultationRequests");

  } catch (error) {
    console.error("Error rejecting consultation:", error);
    req.flash("error_msg", "Failed to reject consultation");
    return res.redirect("/admin/videoConsultationRequests");
  }
};
const VideoConsultationSlot = require("../../Models/ConsultationSlot");

// render form
exports.getVideoConsultationSlots = async (req, res) => {
  try {
    const allSlots = await VideoConsultationSlot.find({}).sort({ date: 1 });
    allSlots.forEach(slot => {
  // Format date as 'Fri Aug 29 2025'
  slot.formattedDate = slot.date.toDateString(); 
});

    res.render("videoConsultationSlots", {
      success: req.flash("success"),
      error: req.flash("error"),
      allSlots, 
    });
  } catch (err) {
    console.error(err);
    req.flash("error", "Something went wrong!");
    res.redirect("/admin/videoConsultationSlots");
  }
};

exports.postVideoConsultationSlots = async (req, res) => {
  try {
    const { date, startTime } = req.body;

    // Convert startTime to array if only one value
    const slotsArray = Array.isArray(startTime) ? startTime : [startTime];

    // Check if slots for this date already exist
    let slotDoc = await VideoConsultationSlot.findOne({ date });
    if (slotDoc) {
      // Append new slots to existing array
      slotDoc.slots.push(...slotsArray.map(time => ({ startTime: time })));
    } else {
      slotDoc = new VideoConsultationSlot({
        date,
        slots: slotsArray.map(time => ({ startTime: time }))
      });
    }

    await slotDoc.save();

    req.flash("success", "Slots saved successfully!");
    res.redirect("/admin/videoConsultationSlots");
  } catch (err) {
    console.error(err);
    req.flash("error", "Something went wrong!");
    res.redirect("/admin/videoConsultationSlots");
  }
};