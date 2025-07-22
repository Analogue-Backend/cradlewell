const YogaSessions = require('../../Models/YogaSessions');
const CarePackage = require('../../Models/CarePackageModel')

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

    if (!instructorName || !date || !startTime || !zoomLink) {
      req.flash('error', 'All fields are required');
      return res.redirect('/admin/yoga-sessions');
    }

    await YogaSessions.create({ instructorName, date, startTime, zoomLink });
    req.flash('success', 'Yoga session added');
    res.redirect('/admin/yoga-sessions');
  } catch (err) {
    console.log(err);
    req.flash('error', 'Failed to add session');
    res.redirect('/admin/yoga-sessions');
  }
};

// Update an existing session
exports.updateSession = async (req, res) => {
  try {
    const { id, instructorName, date, startTime, zoomLink } = req.body;

    if (!id) {
      req.flash('error', 'Session ID missing');
      return res.redirect('/admin/yoga-sessions');
    }

    await YogaSessions.findByIdAndUpdate(id, { instructorName, date, startTime, zoomLink });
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

