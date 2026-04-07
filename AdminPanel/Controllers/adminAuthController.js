const Admin = require("../../Models/AdminModel");
const bcrypt = require("bcryptjs");
const notifications = require("../../Models/notificationModel");
const UserModel = require("../../Models/UserModel");
const { sendPushNotification } = require("../../middlewares/notification");
const sentPasswordMail = require("../../utils/mail");
// const { generateOtp }=require("../../middlewares/auth");
const { generatePassword } = require("../../middlewares/handlers");
const MultiAdmin = require("../../Models/multiAdminModel")
// const { isValidPassword } = require("../../middlewares/auth")


// let otpStore = {}
const isValidEmail = async (email) => {
    const allowedDomains = ['gmail.com', 'yahoo.com', 'domain.com', 'domain.org', 'domain.ac.in', 'edu.in', 'gov.in', 'nic.in', 'institute.com', 'admin.com','analogueitsolutions.com']; // Add institute.com here
    // Updated regex to ensure only valid characters are allowed in the email local part
    const emailRegex = /^[a-z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    // Updated regex to detect if email starts with any special characters, including a dot (.)
    const specialCharAtStartRegex = /^[!@#$%^&*()_+{}|:"<>?,./;'[\]\-=]/;
    // Regex to check if local part contains only special characters
    const specialCharOnlyRegex = /^[!@#$%^&*()_+{}|:"<>?,./;'[\]\-=]+$/;
    try {
        email = email.trim();
        // Check for lowercase letters
        if (email !== email.toLowerCase()) {
            throw new Error('Invalid email format. Please provide lowercase letters.');
        }
        // Check if the email starts with special characters
        if (specialCharAtStartRegex.test(email)) {
            throw new Error('Email should not start with special characters.');
        }
        // Check if the local part contains only special characters
        const [localPart, domainPart] = email.split('@');
        if (specialCharOnlyRegex.test(localPart)) {
            throw new Error('Email local part cannot consist only of special characters.');
        }
        // Check overall email format
        if (!emailRegex.test(email)) {
            throw new Error('Invalid email format.');
        }
        // Ensure the email is split properly
        if (!domainPart || domainPart.split('.').length < 2) {
            throw new Error('Invalid email format. It should be in domain@gmail.com format.');
        }
        // Relaxed domain part validation to allow more segments (like college.edu.in)
        const domainParts = domainPart.split('.');
        if (domainParts.length < 2) {
            throw new Error('Invalid email format. It should have a domain like domain.com or domain.edu.in.');
        }
        // Ensure the domain is in the allowed list (now supporting multi-part domains)
        const isAllowedDomain = allowedDomains.some(domain => domainPart.endsWith(domain));
        if (!isAllowedDomain) {
            throw new Error('Email domain is not allowed. Please provide an email with a valid domain.');
        }
        return { isValid: true };
    } catch (error) {
        return { isValid: false, status: 400, message: error.message };
    }
};

//register admin by postaman localhost:8002/admin/register-admin
const registerAdmin = async (req, res) => {
  try {
    const { name, mobile, email, password } = req.body;
    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      return res.status(400).json({ message: "Admin already exists" });
    }
    const newAdmin = new Admin({ name, mobile, email, password });
    await newAdmin.save();
    res.status(201).json({ message: "Admin registered successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



// Render Login Page
const index = async (req, res) => {
  res.render('login', {
    success: req.flash('success')[0],
    error: req.flash('error')[0]
  });
};

// Admin Login threw admin panel
const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    // 1️⃣ Check Super Admin
    let user = await Admin.findOne({ email: normalizedEmail });
    let role = "admin";

    // 2️⃣ Check Sub Admin
    if (!user) {
      user = await MultiAdmin.findOne({ email: normalizedEmail });
      role = "subadmin";
    }

    if (!user) {
      req.flash("error", "Invalid login credentials");
      return res.redirect("/admin/login");
    }

    // 3️⃣ Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    console.log(isMatch)
    if (!isMatch) {
      req.flash("error", "Invalid login credentials");
      return res.redirect("/admin/login");
    }

    // 4️⃣ Session
    req.session.admin = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role
    };

    req.flash("success", `Welcome, ${user.name}!`);
    return res.redirect("/admin/dashboard");

  } catch (error) {
    console.error("Login error:", error);
    req.flash("error", "Login failed");
    return res.redirect("/admin/login");
  }
};



const forgotPasswordPage = (req, res) => {
  try {
    return res.render("forgotPassword", {
   success: req.flash('success'),
    error: req.flash('error')
    })
  } catch (error) {
    req.flash("error", "Internal server error");
    res.redirect("/admin/login")
  }
};

const sendGeneratedPassword = async (req, res) => {
  try {
    const { email } = req.body;
    // const mailDetails = await isValidEmail(email);
    // if (!mailDetails.isValid) {
    //   req.flash('error', 'Invalid email format');
    //   return res.redirect('/admin/forgot-password');
    // }
    const adminExists = await Admin.findOne({ email });
    if (!adminExists) {
      req.flash("error", "Email does not have admin access");
      return res.redirect("/admin/forgot-password");
    }

      
    const newPassword = generatePassword(12);
    adminExists.password = newPassword;
    await adminExists.save();
    console.log("New password:", newPassword);
    console.log("Hashed password:", adminExists.password);
    const mailSuccess = await sentPasswordMail(newPassword, adminExists.email);
    if (mailSuccess) {
      req.flash("success", "A new password has been sent to your email");
      return res.redirect("/admin/login");
    } else {
      req.flash("error", "Failed to send new password");
      return res.redirect("/admin/forgot-password");
    }
  } catch (error) {
    console.log(error);
    req.flash("error", "Internal server error");
    return res.redirect("/admin/login");
  }
};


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


const renderNotificationsPage = async (req, res) => {
  try {
    res.render('notifications', {
      success: req.flash('success'),
      error: req.flash('error')
    });
  } catch (error) {
    console.error("Error rendering notifications page:", error);
    res.status(500).send("Error loading notifications page");
  }
};

const sendNotifications = async (req, res) => {
  try {
    const { title, message } = req.body;

    if (!title || !message) {
      req.flash("error", "Title and message are required");
      return res.redirect("/admin/notifications");
    }

    const users = await UserModel.find(
      { fcmToken: { $ne: null } },
      "_id phone fcmToken fcmTokenType"
    ).lean();

    if (!users.length) {
      req.flash("error", "No users found with valid FCM tokens");
      return res.redirect("/admin/notifications");
    }

    const recipients = [];

    await Promise.all(
      users.map(async (user) => {
        const { _id, phone, fcmToken, fcmTokenType } = user;

        try {
          const result = await sendPushNotification(
            _id,
            fcmToken,
            fcmTokenType,
            title,
            message,
            {}
          );

          if (result.success) {
            recipients.push({
              userId: _id,
              phone,
              fcmToken,
              fcmTokenType,
              responseId: result.responseId,
              read: false,
            });
          }
        } catch (err) {
          console.error(`Failed to send notification to user ${_id}:`, err);
        }
      })
    );

    if (recipients.length > 0) {
      await notifications.create({
        title,
        body: message,
        recipients,
        status: "sent",
      });

      req.flash(
        "success",
        `Notification sent successfully !`
      );
    } else {
      req.flash("error", "Notification failed to send to all users");
    }
  } catch (err) {
    console.error("Notification error:", err);
    req.flash("error", "Something went wrong");
  }

  res.redirect("/admin/notifications");
};


module.exports = {
  registerAdmin,
  index,
  loginAdmin,
  logout,
  forgotPasswordPage,
  sendGeneratedPassword,
  renderNotificationsPage,
  sendNotifications,
};