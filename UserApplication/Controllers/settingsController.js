const Settings = require("../../Models/settingsModel");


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

