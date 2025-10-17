const { handleFileUpload } = require("../../middlewares/auth");
const videoConsultations = require("../../Models/videoConsultations");
const Notification = require("../../Models/notificationModel");
const { sendPushNotification } = require("../../middlewares/notification"); 
const UserModel = require('../../Models/UserModel')
const VideoConsultationSlot = require('../../Models/ConsultationSlot');
const DoctorsModel = require("../../Models/DoctorsModel");


exports.getAllVideoConsultationRequests = async (req, res) => {
  try {
    // Fetch all consultations
    const consultations = await videoConsultations
      .find()
      .populate('userId', 'profile.fullName email')
      .populate('babyId', 'name')
      .populate('specializationId', 'specializationName')
      .sort({ createdAt: -1 });

    // Fetch all active doctors
    const allDoctors = await DoctorsModel.find({ isActive: true }).populate(
      'specialization',
      'specializationName'
    );

    // Group doctors by specialization ID
    const doctorsBySpecialization = {};
    allDoctors.forEach((doc) => {
      const specId = doc.specialization?._id?.toString();
      if (specId) {
        if (!doctorsBySpecialization[specId]) doctorsBySpecialization[specId] = [];
        doctorsBySpecialization[specId].push({
          _id: doc._id,
          doctorName: doc.doctorName,
          specializationName: doc.specialization?.specializationName || '',
        });
      }
    });

    // Attach filtered doctors to each consultation
    consultations.forEach((consultation) => {
      const specId = consultation.specializationId?._id?.toString();
      const specName = consultation.specializationName?.toLowerCase();

      if (specId && doctorsBySpecialization[specId]) {
        consultation.doctors = doctorsBySpecialization[specId];
      } else {
        // fallback: match doctors by specialization name (case-insensitive)
        const matchingDoctors = allDoctors.filter(
          (doc) => doc.specialization?.specializationName?.toLowerCase() === specName
        );
        consultation.doctors = matchingDoctors;
      }
    });

    res.render('videoConsultationRequests', {
      consultations,
      success: req.flash('success'),
      error: req.flash('error'),
    });
  } catch (error) {
    console.error('Error fetching video consultations:', error);
    req.flash('error', 'Failed to fetch video consultations');
    return res.redirect('/admin/dashboard');
  }
};



exports.approveVideoConsultation = async (req, res) => {
  try {
    const { zoomLink,doctorId  } = req.body;
    const { id } = req.params;
    if (!zoomLink ) {
      req.flash("error", "Zoom link is are required");
      return res.redirect("/admin/videoConsultationRequests");
    }
    const zoomRegex = /^https:\/\/(www\.)?zoom\.us\/(j|my)\/[a-zA-Z0-9?=&]+$/;
    if (!zoomRegex.test(zoomLink.trim())) {
      req.flash("error", "Please approve with a valid Zoom Link.");
      return res.redirect("/admin/videoConsultationRequests");
    }
    const consultation = await videoConsultations.findById(id).populate('doctorId','profile.fullName').populate('userId','fcmToken fcmTokenType fullName'); ;
    if (!consultation) {
      req.flash("error", "Consultation not found");
      return res.redirect("/admin/videoConsultationRequests");
    }
      // Validate doctor
    const doctor = await DoctorsModel.findById(doctorId);
    if (!doctor) {
      req.flash("error", "Selected doctor not found");
      return res.redirect("/admin/videoConsultationRequests");
    }


const parseDateTime = (dateStr, timeStr) => {
  if (!dateStr || !timeStr) return null;

  dateStr = dateStr.trim();
  timeStr = timeStr.trim().toUpperCase();

  let year, month, day;

  // Detect format: YYYY-MM-DD
  const isoDateMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoDateMatch) {
    [, year, month, day] = isoDateMatch.map(Number);
    month -= 1; // JS months are 0-indexed
  } else {
    // Try DD-MM-YYYY
    const dmyMatch = dateStr.match(/^(\d{2})-(\d{2})-(\d{4})$/);
    if (!dmyMatch) return null;
    [, day, month, year] = dmyMatch.map(Number);
    month -= 1;
  }

  let hours, minutes;

  // Check if 24-hour format HH:mm
  const time24Match = timeStr.match(/^(\d{1,2}):(\d{2})$/);
  if (time24Match) {
    [, hours, minutes] = time24Match.map(Number);
  } else {
    // Check 12-hour format hh:mmAM/PM
    const time12Match = timeStr.match(/^(\d{1,2}):(\d{2})(AM|PM)$/);
    if (!time12Match) return null;
    let [_, hh, min, period] = time12Match;
    hh = parseInt(hh, 10);
    min = parseInt(min, 10);
    if (period === 'PM' && hh !== 12) hh += 12;
    if (period === 'AM' && hh === 12) hh = 0;
    hours = hh;
    minutes = min;
  }

  const dateObj = new Date(year, month, day, hours, minutes, 0);

  if (isNaN(dateObj.getTime())) return null;

  return dateObj;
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

    const doctorName = consultation.doctorId?.profile?.fullName || "Doctor";
    consultation.status = "approved";
    consultation.zoomLink = zoomLink;
     consultation.doctorId = doctor._id; // store reference
    consultation.doctorName = doctor.doctorName;
    

    await consultation.save();
    const title = "Video Consultation Approved";
    const body = `Your consultation with Dr. ${consultation.doctorName} has been approved. Please join using the provided Zoom link.`;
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
    const  id  = req.params.id;
    const { reasonForRejection } = req.body;
    const videoConsultation = await videoConsultations.findByIdAndUpdate(
      id,
      {
        status: "rejected",
        reasonForRejection: reasonForRejection || "No reason provided"
      },
      { new: true }
    );

    if (!videoConsultation ) {
      req.flash("error", "Consultation not found");
      return res.redirect("/admin/videoConsultationRequests");
    }
    const user = await UserModel.findById(videoConsultation.userId);
    console.log(user)
   if (user?.fcmToken && user?.fcmTokenType) {
      const title = " Video Consultation Rejected";
      const body = `Your video consultation scheduled on ${videoConsultation.date || "Unknown Date"} was rejected.\nReason: ${reasonForRejection || "No reason provided"}`;
      
      console.log(title);
      console.log(body);
      const response = await sendPushNotification(
        user._id,
        user.fcmToken,
        user.fcmTokenType,
        title,
        body,
        { type: "videoConsultationRejected", consultationId: videoConsultation._id }
      );
      await Notification.create({
        title,
        body,
        recipients: [
          {
            userId: user._id,
            fcmToken: user.fcmToken,
            fcmTokenType: user.fcmTokenType,
            responseId: response.responseId || null,
            read: false,
          },
        ],
        status: response.success ? "sent" : "failed",
        type: "videoConsultationRejected",
      });
    }
    req.flash("success", "Video consultation rejected and user notified.");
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


exports.createVideoConsultationSlots = async (req, res) => {
  try {
    const { date, startTime } = req.body;
    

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