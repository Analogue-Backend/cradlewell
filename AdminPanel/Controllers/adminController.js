const bcrypt = require("bcrypt");
const Admin = require("../../Models/AdminModel");
const User = require("../../Models/UserModel");
const Baby = require("../../Models/BabyModel");
const Nurse = require('../../Models/NurseModel');
const userSubscription = require('../../Models/UserSubscriptionModel')


exports.dashboard = async function (req, res) {
  const userCount = await User.countDocuments();
  const nurseCount = await Nurse.countDocuments();
  const userSubscriptionsCount = await userSubscription.countDocuments();

  const { name } = req.session.admin;
  try {
    return res.render('dashboard', {
      userCount,
      nurseCount,
      userSubscriptionsCount,
      name,

      success: req.flash('success'),
      error: req.flash('error'),
    });
  } catch (error) {
    console.error('Error rendering dashboard:', error.message, error.stack);
    req.flash('error', 'An unexpected error occurred. Please try again.');
    res.redirect('/admin/login');
  }
};

exports.adminProfile = async (req, res) => {
  try {
    // const admin = await Admin.findById(req.session.admin._id);
    const admin = await Admin.findOne();
  
    return res.render("admin", {
      adminExists : admin,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    console.error("Error loading dashboard:", error);
    req.flash("error", "Something went wrong!");
    return res.redirect("/admin/login"); 
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const adminId = req.params.id;
    
    const { name, email, password,mobile } = req.body;
    console.log("Updating admin profile with data:", { name, email, password, mobile });
    const adminExists = await Admin.findById(adminId);
    if (!adminExists) {
      req.flash("error", "Admin not found");
      return res.redirect("/admin/dashboard")
    }
    if (adminExists.email !== email) {
      const existingByEmail = await Admin.findOne({ email });
      if (existingByEmail) {
        req.flash("error", "Email already exists");
        return res.redirect("/admin/adminProfile")
      }
      adminExists.email = email || adminExists.email;
    }
    const trimmedPassword = password ? password.trim() : "";
    console.log("Trimmed password:", trimmedPassword);
    console.log("Current password:", adminExists.password);
    if (trimmedPassword) {
      const hashedPassword = await bcrypt.hash(trimmedPassword, 10)
      adminExists.password = hashedPassword || adminExists.password;
    }
    adminExists.name = name || adminExists.name;
    adminExists.mobile = mobile || adminExists.mobile;
    console.log(adminExists.name)
    await adminExists.save();
    req.flash("success", "Profile updated successfully");
    return res.redirect("/admin/adminProfile");

  } catch (error) {
    console.log(error);
    req.flash("error", "Internal server error");
    return res.redirect("/admin/dashboard");
  }
}



exports.getUser = async (req, res) => {
  try {
    const users = await User.find({ "profile.isKycVerified": true });

    return res.render("allUsers", {
      users,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    req.flash("error", "Internal server error");
    return res.redirect("/admin/dashboard");
  }
};


exports.viewUserBabies = async (req, res) => {
  try {
    const userId = req.params.userId;

    const user = await User.findById(userId);
    if (!user) return res.status(404).render("404", { message: "User not found" });

    const babies = await Baby.find({ userId });

    res.render("userBabies", { user, babies });
  } catch (error) {
    res.status(500).render("500", { message: "Server error", error: error.message });
  }
};


exports.getKycRequests = async (req, res) => {
  try {
    const users = await User.find({
      "profile.isKycVerified": false,
      // "profile.kycVerificationDate": { $exists: true },
    });

    res.render("kycRequests", {
      users,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (err) {
    res.render("admin/kycRequests", {
      users: [],
      error: "Failed to fetch KYC requests",
    });
  }
};



exports.updateKycStatus = async (req, res) => {
  try {
    const { userId, action } = req.body;
    const user = await User.findById(userId);

    if (!user) {
      req.flash("error", "User not found");
      return res.redirect("/admin/kyc-verification");
    }

    if (action === "accept") {
      user.profile.isKycVerified = true;
    } else if (action === "reject") {
      user.profile.isKycVerified = false;
    }

    await user.save();

    req.flash("success", `KYC ${action}ed successfully for ${user.profile.fullName}`);
    res.redirect("/admin/allUsers");
  } catch (err) {
    console.error(err);
    req.flash("error", "Something went wrong");
    res.redirect("/admin/allUsers");
  }
};
