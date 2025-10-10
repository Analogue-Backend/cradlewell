const nurseSettings = require("../../Models/nurseSettingsModel");

exports.getNeedHelp = async (req, res) => {
  try {
    const settings = await nurseSettings.findOne();
    if (!settings) {
      return res.status(404).json({ success: false, message: "Settings not found" });
    }
    res.status(200).json({
      emailSupport: settings.emailSupport,
      contactSupport: settings.contactSupport,
      emergencyHotline: settings.emergencyHotline,
      whatsAppNumber:settings.whatsAppNumber
    });
  } catch (error) {
    console.error("Error fetching need help settings:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
exports.getSosNumber = async (req,res) =>{
  try{
     const settings = await nurseSettings.findOne(); 

    if (!settings) {
      return res.status(404).json({ success: false, message: "Settings not found" });
    }
      res.status(200).json({
      emergencyHotline: settings.emergencyHotline
    });
  }
    catch (error) {
    console.error("Error fetching need help settings:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
  
};

exports.getSettings =  async (req, res) => {
  try {
    const settings = await nurseSettings.findOne(); 

    if (!settings) {
      return res.status(404).json({ success: false, message: "Settings not found" });
    }
    res.status(200).json({
      termsAndConditions: settings.termsAndConditions,
      privacyPolicy: settings.exchangePolicy,
    });
  } catch (error) {
    console.error("Error fetching settings:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};



