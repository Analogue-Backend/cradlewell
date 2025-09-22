const { handleFileUpload } = require("../../middlewares/auth");
const videoConsultations = require("../../Models/videoConsultations");
const Notification = require("../../Models/notificationModel");
const { sendPushNotification } = require("../../middlewares/notification"); 

exports.getAllVideoConsultationRequests = async (req, res) => {
  try {
    const consultations = await videoConsultations.find().populate('userId', 'profile.fullName email').populate('babyId', 'name').sort({ createdAt: -1 });
   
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
      req.flash("error", "Zoom link and doctor name are required");
      return res.redirect("/admin/videoConsultationRequests");
    }

    const zoomRegex = /^https:\/\/(www\.)?zoom\.us\/(j|my)\/[a-zA-Z0-9?=&]+$/;
    if (!zoomRegex.test(zoomLink.trim())) {
      req.flash("error", "Please approve with a valid Zoom Link.");
      return res.redirect("/admin/videoConsultationRequests");
    }

    if (!doctorImage) {
      req.flash("error", "Doctor Image is required");
      return res.redirect("/admin/videoConsultationRequests");
    }

    // Fetch the consultation
    const consultation = await videoConsultations.findById(id);
    if (!consultation) {
      req.flash("error", "Consultation not found");
      return res.redirect("/admin/videoConsultationRequests");
    }

    // --- Validate that date/time is not in the past ---
    const parseDateTime = (dateStr, timeStr) => {
      // dateStr expected in DD-MM-YYYY format
      const dateMatch = dateStr.match(/(\d{2})-(\d{2})-(\d{4})/);
      if (!dateMatch) return null;

      let [_, dd, mm, yyyy] = dateMatch;
      dd = parseInt(dd);
      mm = parseInt(mm) - 1; // JS months are 0-indexed
      yyyy = parseInt(yyyy);

      // timeStr expected in 12-hour format, e.g., "10:30AM"
      const timeMatch = timeStr.match(/(\d{1,2}):(\d{2})(AM|PM)/i);
      if (!timeMatch) return null;

      let [__, hh, min, period] = timeMatch;
      hh = parseInt(hh);
      min = parseInt(min);

      if (period.toUpperCase() === 'PM' && hh !== 12) hh += 12;
      if (period.toUpperCase() === 'AM' && hh === 12) hh = 0;

      return new Date(yyyy, mm, dd, hh, min, 0);
    };

    const selectedDateTime = parseDateTime(consultation.date, consultation.time);
    if (!selectedDateTime) {
      req.flash("error", "Invalid consultation date/time");
      return res.redirect("/admin/videoConsultationRequests");
    }

    if (selectedDateTime < new Date()) {
      req.flash("error", "⚠ Cannot approve a consultation for a past date or time.");
      return res.redirect("/admin/videoConsultationRequests");
    }

    // Upload doctor image
    const doctorImagePath = await handleFileUpload(doctorImage, "DoctorImages");

    // Approve consultation
    consultation.status = "approved";
    consultation.zoomLink = zoomLink;
    consultation.doctorName = doctorName;
    consultation.doctorImage = doctorImagePath;

    await consultation.save();

    // Send push notification (optional)
    const title = "Video Consultation Approved";
    const body = `Your consultation with Dr. ${doctorName} has been approved. Please join using the provided Zoom link.`;

    const fcmToken = consultation.userId?.fcmToken;
    const fcmTokenType = consultation.userId?.fcmTokenType;

    if (fcmToken && fcmTokenType) {
      const response = await sendPushNotification(
        consultation.userId._id,
        fcmToken,
        fcmTokenType,
        title,
        body,
        { consultationId: consultation._id.toString(), zoomLink }
      );

      await Notification.create({
        title,
        body,
        recipients: [
          {
            userId: consultation.userId._id,
            fcmToken,
            fcmTokenType,
            responseId: response.responseId || null,
            read: false,
          },
        ],
        status: response.success ? "sent" : "failed",
      });
    }

    req.flash("success", "Video consultation approved successfully.");
    return res.redirect("/admin/videoConsultationRequests");

  } catch (error) {
    console.error("Error approving consultation:", error);
    req.flash("error", "Internal Server Error");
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

    if (!updated) {
      req.flash("error", "Consultation not found");
      return res.redirect("/admin/videoConsultationRequests");
    }

    req.flash("success", "Video consultation rejected successfully.");
    return res.redirect("/admin/videoConsultationRequests");

  } catch (error) {
    console.error("Error rejecting consultation:", error);
    req.flash("error", "Failed to reject consultation");
    return res.redirect("/admin/videoConsultationRequests");
  }
};

exports.deleteVideoConsultation = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await videoConsultations.findByIdAndDelete(id);

    if (!deleted) {
      req.flash('error', 'Video consultation not found');
      return res.redirect('/admin/videoConsultationRequests');
    }

    req.flash('success', 'Video consultation deleted successfully');
    return res.redirect('/admin/videoConsultationRequests');
  } catch (error) {
    console.error('Error deleting consultation:', error);
    req.flash('error', 'Failed to delete video consultation');
    return res.redirect('/admin/videoConsultationRequests');
  }
};






const VideoConsultationSlot = require('../../Models/ConsultationSlot');



// Get all video consultation slots
exports.getVideoConsultationSlots = async (req, res) => {
  try {
    const allSlots = await VideoConsultationSlot.find({}).sort({ date: -1 });
    
    // Format the data for display
    const formattedSlots = allSlots.map(slot => {
      const slotDate = new Date(slot.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      return {
        date: slot.date.toISOString().split('T')[0],
        formattedDate: slotDate.toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        }),
        dayOfWeek: slotDate.toLocaleDateString('en-US', { weekday: 'long' }),
        slots: slot.timeSlots,
        isPast: slotDate < today
      };
    });
    
    res.render('videoConsultationSlots', { 
      title: 'Video Consultation Slots',
      allSlots: formattedSlots,
      success: req.flash('success'),
      error: req.flash('error')
    });
  } catch (error) {
    console.error('Error fetching video consultation slots:', error);
    req.flash('error', 'Failed to load consultation slots');
    res.redirect('/admin/dashboard');
  }
};

// Create new video consultation slots
exports.createVideoConsultationSlots = async (req, res) => {
  try {
    const { date, startTime } = req.body;
    
    // Check if slots already exist for this date
    const existingSlot = await VideoConsultationSlot.findOne({ date: new Date(date) });
    
    if (existingSlot) {
      req.flash('error', 'Slots already exist for this date. Please edit instead.');
      return res.redirect('/admin/videoConsultationSlots');
    }
    
    // Handle multiple time slots (if added via the UI)
    const timeSlots = Array.isArray(startTime) ? 
      startTime.map((time, index) => ({
        startTime: time,
      
      })) : [{
        startTime: startTime,
      
      }];
    
    // Remove duplicates
    const uniqueSlots = timeSlots.filter((slot, index, self) =>
      index === self.findIndex(s => s.startTime === slot.startTime)
    );
    
    // Create new slot document
    const newSlot = new VideoConsultationSlot({
      date: new Date(date),
      timeSlots: uniqueSlots
    });
    
    await newSlot.save();
    
    req.flash('success', 'Consultation slots created successfully');
    res.redirect('/admin/videoConsultationSlots');
  } catch (error) {
    console.error('Error creating video consultation slots:', error);
    req.flash('error', 'Failed to create consultation slots');
    res.redirect('/admin/videoConsultationSlots');
  }
};

// Update existing video consultation slots
exports.updateVideoConsultationSlots = async (req, res) => {
  try {
    const { date, startTime } = req.body;
    
    // Find the existing slot
    const existingSlot = await VideoConsultationSlot.findOne({ date: new Date(date) });
    
    if (!existingSlot) {
      req.flash('error', 'No slots found for this date');
      return res.redirect('/admin/videoConsultationSlots');
    }
    
    // Handle multiple time slots
    const timeSlots = Array.isArray(startTime) ? 
      startTime.map((time, index) => ({
        startTime: time,
       
      })) : [{
        startTime: startTime,
       
      }];
    
    // Remove duplicates
    const uniqueSlots = timeSlots.filter((slot, index, self) =>
      index === self.findIndex(s => s.startTime === slot.startTime)
    );
    
    // Update the slot
    existingSlot.timeSlots = uniqueSlots;
    await existingSlot.save();
    
    req.flash('success', 'Consultation slots updated successfully');
    res.redirect('/admin/videoConsultationSlots');
  } catch (error) {
    console.error('Error updating video consultation slots:', error);
    req.flash('error', 'Failed to update consultation slots');
    res.redirect('/admin/videoConsultationSlots');
  }
};

// Delete video consultation slots
exports.deleteVideoConsultationSlots = async (req, res) => {
  try {
    const { date } = req.body;
    
    const result = await VideoConsultationSlot.deleteOne({ date: new Date(date) });
    
    if (result.deletedCount === 0) {
      req.flash('error', 'No slots found for this date');
    } else {
      req.flash('success', 'Consultation slots deleted successfully');
    }
    
    res.redirect('/admin/videoConsultationSlots');
  } catch (error) {
    console.error('Error deleting video consultation slots:', error);
    req.flash('error', 'Failed to delete consultation slots');
    res.redirect('/admin/videoConsultationSlots');
  }
};