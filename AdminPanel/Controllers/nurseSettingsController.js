  const nurseSettings = require("../../Models/nurseSettingsModel")

  
  exports.nurseAllSettings = async (req, res) => {
        try {
            const allNurseSettings = await nurseSettings.findOne().sort({ createdAt: -1 });
            return res.render("nursePolicies", {
                allNurseSettings,
                success: req.flash("success"),
                error: req.flash("error"),
            })
        } catch (error) {
            console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/dashboard");
        }
    },
        exports.nurseSupportDetails = async (req, res) => {
        try {
            const allSettings = await nurseSettings.findOne().sort({ createdAt: -1 });
            return res.render("nurseSupport", {
                allSettings,
                success: req.flash("success"),
                error: req.flash("error"),
            })
        } catch (error) {
            console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/dashboard");
        }
    },
     exports.fee = async (req, res) => {
        try {
            const allSettings = await nurseSettings.findOne().sort({ createdAt: -1 });
            return res.render("fee", {
                allSettings,
                success: req.flash("success"),
                error: req.flash("error"),
            })
        } catch (error) {
            console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/dashboard");
        }
    },
    // exports.updateNurseSettings = async (req, res) => {
    //     try {
    //         const settingsId = req.params.id;
    //         console.log(settingsId)
    //         const { redirection, generalInfo, aboutUs, exchangePolicy, termsAndConditions, refundPolicy, cancellationPolicy, emailSupport, contactSupport,whatsAppNumber, emergencyHotline,gstAmount} = req.body;
    //         if (!settingsId) {
    //             req.flash("error", "Invalid settings ID");
    //             return res.redirect("/admin/dashboard")
    //         }
    //         const allNurseSettings = await nurseSettings.findById(settingsId);
    //         if (!allNurseSettings) {
    //             req.flash("error", "Invalid settings details");
    //             return res.redirect("/admin/dashboard")
    //         }
    //         allNurseSettings.generalInfo = generalInfo || allNurseSettings.generalInfo;
    //         allNurseSettings.aboutUs = aboutUs || allNurseSettings.aboutUs;
    //         allNurseSettings.exchangePolicy = exchangePolicy || allNurseSettings.exchangePolicy;
    //         allNurseSettings.termsAndConditions = termsAndConditions || allNurseSettings.termsAndConditions;
    //         allNurseSettings.refundPolicy = refundPolicy || allNurseSettings.refundPolicy;
    //         allNurseSettings.cancellationPolicy = cancellationPolicy || allNurseSettings.cancellationPolicy;
    //         allNurseSettings.emailSupport = emailSupport || allNurseSettings.emailSupport;
    //         allNurseSettings.contactSupport = contactSupport || allNurseSettings.contactSupport;
    //         allNurseSettings.whatsAppNumber = whatsAppNumber || allNurseSettings.whatsAppNumber;
    //         allNurseSettings.emergencyHotline = emergencyHotline || allNurseSettings.emergencyHotline;
    //         allNurseSettings.gstAmount =  gstAmount || allNurseSettings.gstAmount;

    //         await allNurseSettings.save();
    //         if (redirection === "policies") {
    //             req.flash("success", "Nurse Policies updated successfully");
    //             return res.redirect("/admin/nursesettings");
    //         } else if (redirection === "support") {
    //             req.flash("success", " Nurse Support details updated successfully");
    //             return res.redirect("/admin/nursesupport");
    //         // } else if (redirection === "fee") {
    //         //     req.flash("success", "Platform fee and Delivery charges updated successfully");
    //         //     return res.redirect("/admin/fee");
    //         } else {
    //             req.flash("error", "Invalid settings");
    //             return res.redirect("/admin/dashboard");
    //         }
    //     } catch (error) {
    //         console.log(error);
    //         req.flash("error", "Internal server error");
    //         return res.redirect("/admin/dashboard");
    //     }
    // };




    exports.updateNurseSettings = async (req, res) => {
  try {
    const {
      redirection,
      generalInfo,
      aboutUs,
      exchangePolicy,
      termsAndConditions,
      refundPolicy,
      cancellationPolicy,
      emailSupport,
      contactSupport,
      whatsAppNumber,
      emergencyHotline,
      gstAmount
    } = req.body;

    // 🔥 FIND OR CREATE
    let allNurseSettings = await nurseSettings.findOne();

    if (!allNurseSettings) {
      allNurseSettings = new nurseSettings();
    }

    // ✅ UPDATE FIELDS
    allNurseSettings.generalInfo = generalInfo || allNurseSettings.generalInfo;
    allNurseSettings.aboutUs = aboutUs || allNurseSettings.aboutUs;
    allNurseSettings.exchangePolicy = exchangePolicy || allNurseSettings.exchangePolicy;
    allNurseSettings.termsAndConditions = termsAndConditions || allNurseSettings.termsAndConditions;
    allNurseSettings.refundPolicy = refundPolicy || allNurseSettings.refundPolicy;
    allNurseSettings.cancellationPolicy = cancellationPolicy || allNurseSettings.cancellationPolicy;
    allNurseSettings.emailSupport = emailSupport || allNurseSettings.emailSupport;
    allNurseSettings.contactSupport = contactSupport || allNurseSettings.contactSupport;
    allNurseSettings.whatsAppNumber = whatsAppNumber || allNurseSettings.whatsAppNumber;
    allNurseSettings.emergencyHotline = emergencyHotline || allNurseSettings.emergencyHotline;
    allNurseSettings.gstAmount = gstAmount || allNurseSettings.gstAmount;

    await allNurseSettings.save();

    // 🔁 REDIRECTION
    if (redirection === "policies") {
      req.flash("success", "Nurse Policies updated successfully");
      return res.redirect("/admin/nursesettings");
    } else if (redirection === "support") {
      req.flash("success", "Nurse Support details updated successfully");
      return res.redirect("/admin/nursesupport");
    } else {
      req.flash("error", "Invalid settings");
      return res.redirect("/admin/dashboard");
    }

  } catch (error) {
    console.log(error);
    req.flash("error", "Internal server error");
    return res.redirect("/admin/dashboard");
  }
};


