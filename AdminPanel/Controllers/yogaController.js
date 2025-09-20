const YogaSessions = require('../../Models/YogaSessions');
const CarePackage = require('../../Models/CarePackageModel')
const { handleFileUpload, deleteFile } = require("../../middlewares/auth");
const Notification = require("../../Models/notificationModel");
const { sendPushNotification } = require("../../middlewares/notification"); 
const notificationModel = require('../../Models/notificationModel');
const UserSubscriptionModel = require('../../Models/UserSubscriptionModel');
const UserModel = require('../../Models/UserModel');
// List all sessions
exports.getAllSessions = async (req, res) => {
  try {
    const sessions = await YogaSessions.find().sort({ date: 1, startTime: 1 });
    res.render('yogaSessions', {
      sessions,
      success: req.flash('success'),
      error: req.flash('error')
    });
  } catch (err) {
    console.log(err);
    req.flash('error', 'Failed to fetch yoga sessions');
    res.redirect('/admin/dashboard');
  }
};

// Add a new session
exports.addSession = async (req, res) => {
  try {
    const { instructorName, date, startTime, zoomLink } = req.body;
    const instructorImage = req.files ? req.files.instructorImage : null;
  

    if (!instructorImage) {
      req.flash('error', 'Instructor image is required');
      return res.redirect('/admin/yoga-sessions');
    }

    if (!instructorName || !date || !startTime || !zoomLink) {
      req.flash('error', 'All fields are required');
      return res.redirect('/admin/yoga-sessions');
    }

    const existingSession = await YogaSessions.findOne({ date, startTime });
    if (existingSession) {
      req.flash('error', 'A session already exists for this date and time slot');
      return res.redirect('/admin/yoga-sessions');
    }
    const instructorImagePath = await handleFileUpload(instructorImage, "Yogainstructors");


    await YogaSessions.create({ instructorName, date, startTime, zoomLink , instructorImage: instructorImagePath });
    req.flash('success', 'Yoga session added');
    res.redirect('/admin/yoga-sessions');
  } catch (err) {
    console.log(err);
    req.flash('error', 'Failed to add session');
    res.redirect('/admin/yoga-sessions');
  }
};

exports.updateSession = async (req, res) => {
  try {
    const { id, instructorName, date, startTime, zoomLink } = req.body;
    const instructorImage = req.files ? req.files.instructorImage : null;
    console.log(instructorImage)

    if (!id) {
      req.flash('error', 'Session ID missing');
      return res.redirect('/admin/yoga-sessions');
    }
    console.log(id)

    // Find the existing session to get the current image path
    const existingSession = await YogaSessions.findById(id);
    console.log(existingSession)
    if (!existingSession) {
      req.flash('error', 'Session not found');
      return res.redirect('/admin/yoga-sessions');
    }

    let updateData = { instructorName, date, startTime, zoomLink ,instructorImage };
     console.log(updateData)
    
    // If a new image is uploaded, handle it and delete the old one
    if (instructorImage) {
      console.log(instructorImage)
      // Upload new image
      const instructorImagePath = await handleFileUpload(instructorImage, "Yogainstructors");
      updateData.instructorImage = instructorImagePath;
      
      // Delete the old image file
      if (existingSession.instructorImage) {
        await deleteFile(existingSession.instructorImage);
      }
    }

    await YogaSessions.findByIdAndUpdate(id, updateData);
    req.flash('success', 'Yoga session updated Successfully');
    res.redirect('/admin/yoga-sessions');
  } catch (err) {
    console.log(err);
    req.flash('error', 'Failed to update session');
    res.redirect('/admin/yoga-sessions');
  }
};

// Delete a session
exports.deleteSession = async (req, res) => {
  try {
    const { id } = req.params;
    
    const session = await YogaSessions.findById(id);
    if (!session) {
      req.flash('error', 'Session not found');
      return res.redirect('/admin/yoga-sessions');
    }
    
    if (session.instructorImage) {
      console.log(session.instructorImage)
      await deleteFile(session.instructorImage);
    }
   
    await YogaSessions.findByIdAndDelete(id);
    req.flash('success', 'Yoga Session deleted successfully');
    res.redirect('/admin/yoga-sessions');
  } catch (err) {
    console.log(err);
    req.flash('error', 'Failed to delete session');
    res.redirect('/admin/yoga-sessions');
  }
};



// controller: carePackageController.js
exports.toggleYogaSession = async (req, res) => {
  try {
    const packageId = req.params.packageId;

    const pkg = await CarePackage.findById(packageId);
    if (!pkg) return res.status(404).json({ success: false, message: "Package not found" });

    pkg.yogaEnabled = !pkg.yogaEnabled;
    await pkg.save();

    // ✅ Only send notifications when enabling Yoga
    if (pkg.yogaEnabled) {
      const activeSubscriptions = await UserSubscriptionModel.find({
        carePackageId: packageId,
        endDate: { $gte: new Date() },
        paymentStatus: { $nin: ["failed", "cancelled"] }
      });

      for (const sub of activeSubscriptions) {
        const user = await UserModel.findById(sub.userId);
        if (user?.fcmToken && user?.fcmTokenType) {
          const title = "🧘 Yoga Sessions Enabled";
          const body = `Great news! Yoga sessions are now available with your package "${pkg.name}".`;

          const response = await sendPushNotification(
            user._id,
            user.fcmToken,
            user.fcmTokenType,
            title,
            body,
            { type: "yogaEnabled", role: "user", subscriptionId: sub._id }
          );

          await notificationModel.create({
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
            type: "yogaEnabled",
          });
        }
      }
    }

    res.status(200).json({
      success: true,
      message: `Yoga sessions ${pkg.yogaEnabled ? "enabled" : "disabled"} for package.`,
      yogaEnabled: pkg.yogaEnabled
    });
  } catch (err) {
    console.error("Toggle yoga error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

