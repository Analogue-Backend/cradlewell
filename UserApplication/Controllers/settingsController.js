const Settings = require("../../Models/settingsModel");
const CarePackage = require("../../Models/CarePackageModel");
const UserSubscription = require("../../Models/UserSubscriptionModel");
const YogaSessions = require("../../Models/YogaSessions");
const SlotAssignment = require("../../Models/SlotAssignmentModel");

// GET About Us & Terms and Conditions
exports.getSettings =  async (req, res) => {
  try {
    const settings = await Settings.findOne(); // get first settings document

    if (!settings) {
      return res.status(404).json({ success: false, message: "Settings not found" });
    }

    res.status(200).json({
      aboutUs: settings.aboutUs,
      termsAndConditions: settings.termsAndConditions,
      privacyPolicy: settings.exchangePolicy,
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


// API to get current plan for a user
exports.getCurrentPlan = async (req, res) => {
  try {
    const userId = req.userId; 
    const slot = await SlotAssignment.findOne({ userId })
      .sort({ createdAt: -1 })
      .populate({ path: "subscriptionId", model: UserSubscription });

    if (!slot) {
      return res.status(404).json({ message: "No active plan found" });
    }

    const subscription = slot.subscriptionId;
    if (!subscription) {
      return res.status(404).json({ message: "Subscription details not found" });
    }
    if(subscription.expiresAt < new Date()) {
      return res.status(404).json({ message: "Subscription has expired" });
    }
    subscription.status = "Active";

    const DaysLeft = Math.ceil((subscription.expiresAt - new Date()) / (1000 * 60 * 60 * 24));
    subscription.daysLeft = DaysLeft;

    res.json({
      packageName: slot.packageName,
      timeSlot: slot.timeSlot,
      daysLeft: DaysLeft,
      subscriptionId: subscription._id,
      
      price: subscription.amountPaid/100 || "₹0",
      status: subscription.status || "Inactive",

    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};



