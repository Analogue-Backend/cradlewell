  const settings = require("../../Models/settingsModel")

  
  exports.allSettings = async (req, res) => {
        try {
            const allSettings = await settings.findOne().sort({ createdAt: -1 });
            return res.render("policies", {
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
        exports.supportDetails = async (req, res) => {
        try {
            const allSettings = await settings.findOne().sort({ createdAt: -1 });
            return res.render("support", {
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
            const allSettings = await settings.findOne().sort({ createdAt: -1 });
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
    // exports.updateSettings = async (req, res) => {
    //     try {
    //         const settingsId = req.params.id;
    //         const { redirection, generalInfo, aboutUs, exchangePolicy, termsAndConditions, refundPolicy, cancellationPolicy, emailSupport, contactSupport,whatsAppNumber, emergencyHotline, gstAmount, rating } = req.body;
    //         if (!settingsId) {
    //             req.flash("error", "Invalid settings ID");
    //             return res.redirect("/admin/dashboard")
    //         }
    //         const allSettings = await settings.findById(settingsId);
    //         if (!allSettings) {
    //             req.flash("error", "Invalid settings details");
    //             return res.redirect("/admin/dashboard")
    //         }
    //         allSettings.generalInfo = generalInfo || allSettings.generalInfo;
    //         allSettings.aboutUs = aboutUs || allSettings.aboutUs;
    //         allSettings.exchangePolicy = exchangePolicy || allSettings.exchangePolicy;
    //         allSettings.termsAndConditions = termsAndConditions || allSettings.termsAndConditions;
    //         allSettings.refundPolicy = refundPolicy || allSettings.refundPolicy;
    //         allSettings.cancellationPolicy = cancellationPolicy || allSettings.cancellationPolicy;
    //         allSettings.emailSupport = emailSupport || allSettings.emailSupport;
    //         allSettings.contactSupport = contactSupport || allSettings.contactSupport;
    //         allSettings.whatsAppNumber = whatsAppNumber || allSettings.whatsAppNumber;
    //         allSettings.emergencyHotline = emergencyHotline || allSettings.emergencyHotline;
    //         allSettings.gstAmount = gstAmount || allSettings.gstAmount;
    //         allSettings.rating = rating || allSettings.rating;

    //         await allSettings.save();
    //         if (redirection === "policies") {
    //             req.flash("success", "Policies updated successfully");
    //             return res.redirect("/admin/settings");
    //         } else if (redirection === "support") {
    //             req.flash("success", "Support details updated successfully");
    //             return res.redirect("/admin/support");
    //         } else if (redirection === "fee") {
    //             req.flash("success", "Platform fee and Delivery charges updated successfully");
    //             return res.redirect("/admin/fee");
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





    exports.updateSettings = async (req, res) => {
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
      gstAmount,
      rating
    } = req.body;

    // 🔥 FIND OR CREATE
    let allSettings = await settings.findOne();

    if (!allSettings) {
      allSettings = new settings(); // create empty doc
    }

    // ✅ UPDATE FIELDS
    allSettings.generalInfo = generalInfo || allSettings.generalInfo;
    allSettings.aboutUs = aboutUs || allSettings.aboutUs;
    allSettings.exchangePolicy = exchangePolicy || allSettings.exchangePolicy;
    allSettings.termsAndConditions = termsAndConditions || allSettings.termsAndConditions;
    allSettings.refundPolicy = refundPolicy || allSettings.refundPolicy;
    allSettings.cancellationPolicy = cancellationPolicy || allSettings.cancellationPolicy;
    allSettings.emailSupport = emailSupport || allSettings.emailSupport;
    allSettings.contactSupport = contactSupport || allSettings.contactSupport;
    allSettings.whatsAppNumber = whatsAppNumber || allSettings.whatsAppNumber;
    allSettings.emergencyHotline = emergencyHotline || allSettings.emergencyHotline;
    allSettings.gstAmount = gstAmount || allSettings.gstAmount;
    allSettings.rating = rating || allSettings.rating;

    await allSettings.save();

    // 🔁 REDIRECTION
    if (redirection === "policies") {
      req.flash("success", "Policies updated successfully");
      return res.redirect("/admin/settings");
    } else if (redirection === "support") {
      req.flash("success", "Support details updated successfully");
      return res.redirect("/admin/support");
    } else if (redirection === "fee") {
      req.flash("success", "Platform fee updated successfully");
      return res.redirect("/admin/fee");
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

