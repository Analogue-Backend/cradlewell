const Settings = require("../../Models/settingsModel");
const CarePackage = require("../../Models/CarePackageModel");
const UserSubscription = require("../../Models/UserSubscriptionModel");
const YogaSessions = require("../../Models/YogaSessions");

// GET About Us & Terms and Conditions
exports.getSettings =  async (req, res) => {
  try {
    const settings = await Settings.findOne(); // get first settings document

    if (!settings) {
      return res.status(404).json({ success: false, message: "Settings not found" });
    }

    res.status(200).json({
      aboutUs: settings.aboutUs,
      termsAndConditions: settings.termsAndConditions
    });

  } catch (error) {
    console.error("Error fetching settings:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};


exports.getNeedHelp = async (req, res) => {
  try {
    const settings = await Settings.findOne(); // get first settings document
    if (!settings) {
      return res.status(404).json({ success: false, message: "Settings not found" });
    }
    res.status(200).json({
      emailSupport: settings.emailSupport,
      contactSupport: settings.contactSupport,
      emergencyHotline: settings.emergencyHotline
    });
  } catch (error) {
    console.error("Error fetching need help settings:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};





exports.getYogaAccess = async (req, res) => {
  try {
    const userId = req.userId; // Assuming from auth middleware

    // Find active subscription
    const subscription = await UserSubscription.findOne({
      userId,
      endDate: { $gte: new Date() }, // Not expired
      paymentStatus: "paid"
    }).populate("carePackageId", "yogaEnabled");

    if (!subscription) {
      return res.status(403).json({ success: false, message: "No active subscription found" });
    }

    // Check if package has yoga enabled
    if (!subscription.carePackageId.yogaEnabled) {
      return res.status(403).json({ success: false, message: "Yoga not available in your package" });
    }

    // Fetch all upcoming yoga sessions (today or future)
    const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
    const yogaSessions = await YogaSessions.find({ date: { $gte: today } }).sort({ date: 1, startTime: 1 });

    if (yogaSessions.length === 0) {
      return res.status(200).json({
        success: true,
        message: "Yoga access granted but no upcoming sessions",
        sessions: []
      });
    }

    // Return yoga session details
    return res.status(200).json({
      success: true,
      message: "Yoga access granted",
      sessions: yogaSessions
    });

  } catch (error) {
    console.error("Error checking yoga access:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};



