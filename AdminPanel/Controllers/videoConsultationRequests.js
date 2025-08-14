const videoConsultations = require("../../Models/videoConsultations");

exports.getAllVideoConsultationRequests = async (req, res) => {
  try {
    const consultations = await videoConsultations.find().populate('userId', 'profile.fullName email').populate('babyId', 'name');
    console.log("Video Consultations:", consultations);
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
    const { zoomLink ,doctorName } = req.body;
    const { id } = req.params;

    if (!zoomLink) {
      req.flash('error', 'Zoom link is required.');
      return res.redirect('/admin/video-consultations');
    }

    await videoConsultations.findByIdAndUpdate(id, {
      status: 'approved',
      zoomLink,
      doctorName
    });

    req.flash('success', 'Video consultation approved successfully.');
    res.json({ success: true });
  } catch (error) {
    console.error('Error approving consultation:', error);
    res.status(500).json({ success: false });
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



