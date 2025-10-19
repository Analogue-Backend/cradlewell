const Settings = require("../../Models/settingsModel");

// GET all settings
exports.allSettings = async (req, res) => {
  try {
    const allSettings = await Settings.findOne().sort({ createdAt: -1 });
    return res.render("privacyPolicies", {
      SettingsData: allSettings,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    console.error(error);
    req.flash("error", "Internal server error");
    return res.redirect("/admin/dashboard");
  }
};

// POST update settings
exports.updateSettings = async (req, res) => {
  try {
    const settingsId = req.params.id;
    console.log(settingsId)
    const { userPrivacyPolicy, deleteAccountPolicy,supportUrl } = req.body;
    console.log(req.body)
    if (!settingsId) {
      req.flash("error", "Invalid settings ID");
      return res.redirect("/admin/privacypolicies");
    }
    const allSettings = await Settings.findById(settingsId);
    if (!allSettings) {
      req.flash("error", "Settings not found");
      return res.redirect("/admin/privacypolicies");
    }
    allSettings.userPrivacyPolicy = userPrivacyPolicy || allSettings.userPrivacyPolicy;
    allSettings.deleteAccountPolicy = deleteAccountPolicy || allSettings.deleteAccountPolicy;
    allSettings.supportUrl = supportUrl || allSettings.supportUrl;

    await allSettings.save();
    req.flash("success", "Settings updated successfully");
    return res.redirect("/admin/privacypolicies");
  } catch (error) {
    console.error(error);
    req.flash("error", "Internal server error");
    return res.redirect("/admin/dashboard");
  }
};
