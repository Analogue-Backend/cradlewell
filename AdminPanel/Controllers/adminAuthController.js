const Admin = require("../../Models/AdminModel");
const bcrypt = require("bcrypt");

//register admin by postaman localhost:8002/admin/register-admin
const registerAdmin = async (req, res) => {
  try {
   const { name, mobile, email, password } = req.body;
   const existingAdmin = await Admin.findOne({ email });
       if (existingAdmin) {
           return res.status(400).json({ message: "Admin already exists" });
       }
   const newAdmin = new Admin({ name, mobile, email, password}); // plain password
     await newAdmin.save();
         res.status(201).json({ message: "Admin registered successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Render Login Page
const index = async (req, res) => {
    try {
        return res.render("login", {
            success: req.flash("success"),
            error: req.flash("error"),
        });
    } catch (error) {
        console.error("Error rendering login page:", error);
        req.flash("error", "Internal server error");
        return res.redirect("/admin/login");
    }
};

// Admin Login threw admin panel
const loginAdmin = async (req, res) => {
    try {
        const { email, password } = req.body;
        const admin = await Admin.findOne({ email });
      
        if (!admin) {
            req.flash("error", "Invalid login credentials. Please try again");
            return res.redirect("/admin/login");
        }
        const isMatch = await bcrypt.compare(password, admin.password);
        console.log(admin.password)
        if (!isMatch) {
            req.flash("error", "Invalid login credentials. Please try again");
            return res.redirect("/admin/login");
        }
       req.session.admin = {
            _id: admin._id,
            name: admin.name,
            email: admin.email,
        };

        req.flash("success", `Welcome, ${admin.name}!`);
        res.redirect("/admin/dashboard");
    } catch (error) {
        console.error("Login error:", error);
        req.flash("error", "Login failed! Please try again.");
        return res.redirect("/admin/login");
    }
};


const forgotPasswordPage = (req, res) => {
    try {
        return res.render("forgotPassword", {
            success: req.flash("success"),
            error: req.flash("error")
        })

    } catch (error) {
        req.flash("error", "Internal server error");
        res.redirect("/admin/login")
    }
}

// Admin Logout
const logout = async (req, res) => {
    try {
        req.session.destroy();
        res.redirect("/admin/login");
    } catch (error) {
        console.log(error);
        req.flash("error", "Internal server error");
        res.redirect("/admin/login");
    }
};

module.exports = {
    registerAdmin,
    index,
    loginAdmin,
    logout,
    forgotPasswordPage,

};