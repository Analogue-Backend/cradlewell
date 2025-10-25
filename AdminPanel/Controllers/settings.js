const Settings = require("../../Models/settingsModel");

// GET all settings
exports.allSettings = async (req, res) => {
  try {
    const allSettings = await Settings.findOne().sort({ createdAt: -1 });
    return res.render("PrivacyPolicies", {
      allNurseSettings: allSettings,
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
    const { userPrivacyPolicy, deleteAccountPolicy, supportUrl } = req.body;

    if (!settingsId) {
      req.flash("error", "Invalid settings ID");
      return res.redirect("/admin/dashboard");
    }

    const allSettings = await Settings.findById(settingsId);
    if (!allSettings) {
      req.flash("error", "Settings not found");
      return res.redirect("/admin/PrivacyPolicies");
    }

    allSettings.userPrivacyPolicy = userPrivacyPolicy || allSettings.userPrivacyPolicy;
    allSettings.deleteAccountPolicy = deleteAccountPolicy || allSettings.deleteAccountPolicy;
    allSettings.supportUrl = supportUrl || allSettings.supportUrl;

    await allSettings.save();
    req.flash("success", "Settings updated successfully");
    return res.redirect("/admin/PrivacyPolicies");
  } catch (error) {
    console.error(error);
    req.flash("error", "Internal server error");
    return res.redirect("/admin/PrivacyPolicies");
  }
};
