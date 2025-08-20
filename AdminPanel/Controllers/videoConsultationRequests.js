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
    res.redirect('/admin/dashboard');
  }
};


exports.approveVideoConsultation = async (req, res) => {
  try {
    const { zoomLink, doctorName } = req.body;
    const { id } = req.params;
    const doctorImage = req.files ? req.files.doctorImage : null;

    if (!zoomLink || !doctorName) {
      return res.status(400).json({ 
        success: false, 
        message: 'Zoom link and doctor name are required.' 
      });
    }

    if (!doctorImage) {
      return res.status(400).json({ 
        success: false, 
        message: 'Doctor image is required.' 
      });
    }

    const doctorImagePath = await handleFileUpload(doctorImage, "DoctorImages");
    await videoConsultations.findByIdAndUpdate(id, {
      status: 'approved',
      zoomLink,
      doctorName,
      doctorImage: doctorImagePath
    });

    res.json({ success: true, message: 'Video consultation approved successfully.' });
  } catch (error) {
    console.error('Error approving consultation:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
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

    if (!updated) {
      return res.status(404).json({ success: false, message: "Consultation not found" });
    }

    res.json({ success: true, message: "Video consultation rejected successfully" });
  } catch (error) {
    console.error("Error rejecting consultation:", error);
    res.status(500).json({ success: false, message: "Failed to reject consultation" });
  }
};



