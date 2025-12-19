const MultiAdmin = require("../../Models/multiAdminModel")
const Admin = require("../../Models/AdminModel")
const bcrypt = require("bcryptjs")

exports.renderAdminsPage = async (req, res) => {
  try {
    const admins = await MultiAdmin.find().sort({ createdAt: -1 });

    res.render("admins", {
      admins,
      success: req.flash("success"),
      error: req.flash("error")
    });
  } catch (err) {
    req.flash("error", "Failed to load admins");
    res.redirect("/admin/dashboard");
  }
};


exports.addAdmin = async (req, res) => {
  try {
    if (!req.session.admin || req.session.admin.role !== "admin") {
      req.flash("error", "Access denied");
      return res.redirect("/admin/admins");
    }
    const { name, mobile, email, password } = req.body;


    const normalizedEmail = email.toLowerCase().trim();

    // Check in Admin
    const exists = await Admin.findOne({ email: normalizedEmail });
    if (exists) {
      req.flash("error", "Admin already exists");
      return res.redirect("/admin/admins");
    }

    // Check in MultiAdmin
    const existsInMultiAdmin = await MultiAdmin.findOne({ email: normalizedEmail });
    if (existsInMultiAdmin) {
      req.flash("error", "Admin already exists");
      return res.redirect("/admin/admins");
    }

      // Mobile check in Admin
    const adminMobileExists = await Admin.findOne({ mobile });
    if (adminMobileExists) {
      req.flash("error", "Admin with this phone number already exists");
      return res.redirect("/admin/admins");
    }

     const multiAdminMobileExists = await MultiAdmin.findOne({ mobile });
    if (multiAdminMobileExists) {
      req.flash("error", "Admin with this phone number already exists");
      return res.redirect("/admin/admins");
    }



    await MultiAdmin.create({
      name,
      mobile,
      email: normalizedEmail,
      password,
      role: "subadmin"
    });

    req.flash("success", "Admin added successfully");
    return res.redirect("/admin/admins");

  } catch (err) {
    console.error("Add admin error:", err);
    req.flash("error", err.message || "Failed to add admin");
    return res.redirect("/admin/admins");
  }
};



exports.editAdmin = async (req, res) => {
  try {
    if (!req.session.admin || req.session.admin.role !== "admin") {
      req.flash("error", "Access denied");
      return res.redirect("/admin/admins");
    }

    const { name, mobile, email } = req.body;
    const adminId = req.params.id;

    // Check mobile exists for another admin
    const mobileExists = await MultiAdmin.findOne({
      mobile,
      _id: { $ne: adminId }
    });

    if (mobileExists) {
      req.flash("error", "Phone number already in use by another admin");
      return res.redirect("/admin/admins");
    }

    // Optional: normalize email
    const normalizedEmail = email.toLowerCase().trim();

    // Check email exists for another admin
    const emailExists = await MultiAdmin.findOne({
      email: normalizedEmail,
      _id: { $ne: adminId }
    });

    if (emailExists) {
      req.flash("error", "Email already in use by another admin");
      return res.redirect("/admin/admins");
    }

    await MultiAdmin.findByIdAndUpdate(adminId, {
      name,
      mobile,
      email: normalizedEmail
    });

    req.flash("success", "Admin updated successfully");
    return res.redirect("/admin/admins");

  } catch (err) {
    console.error("Edit admin error:", err);
    req.flash("error", "Failed to update admin");
    return res.redirect("/admin/admins");
  }
};



exports.deleteAdmin = async (req, res) => {
  try {
    // Authorization check (single source of truth)
    if (!req.session.admin || req.session.admin.role !== "admin") {
      req.flash("error", "Access denied");
      return res.redirect("/admin/admins");
    }

    const deletedAdmin = await MultiAdmin.findByIdAndDelete(req.params.id);

    if (!deletedAdmin) {
      req.flash("error", "Admin not found");
      return res.redirect("/admin/admins");
    }

    req.flash("success", "Admin deleted successfully");
    return res.redirect("/admin/admins");

  } catch (err) {
    console.error("Delete admin error:", err);
    req.flash("error", "Failed to delete admin");
    return res.redirect("/admin/admins");
  }
};



exports.resetAdminPassword = async (req, res) => {
  try {
    if (!req.session.admin || req.session.admin.role !== "admin") {
      req.flash("error", "Access denied");
      return res.redirect("/admin/admins");
    }
    const { adminId, password } = req.body;
    console.log(adminId)
    console.log(password)


    const hashed = await bcrypt.hash(password, 10);

    await MultiAdmin.findByIdAndUpdate(adminId, {
      password: hashed
    });

    req.flash("success", "Password updated");
    return res.redirect("/admin/admins");

  } catch (err) {
    req.flash("error", "Failed to update password");
    console.log(err)
    return res.redirect("/admin/admins");
  }
};
