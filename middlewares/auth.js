const path = require("path");
const jwt = require("jsonwebtoken");
const fs = require("fs").promises;
const User = require("../Models/UserModel");
const Nurse = require("../Models/NurseModel");
const admin = require("../Models/AdminModel")
const MultiAdmin = require("../Models/multiAdminModel")

// middlewares/auth.js
exports.generateToken = (userId, tokenType) => {
  if (!["user", "nurse"].includes(tokenType)) {
    throw new Error("Invalid token type");
  }

  return jwt.sign({ userId, tokenType }, process.env.JWT_SECRET, {
    expiresIn: "364d",
  });
};

exports.generateOtp = () => {
    return Math.floor(100000 + Math.random() * 900000);
}
exports.isValidPassword = (password) => {
    return (
        password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password) && /[!@#$%^&*(),.?":{}|<>]/.test(password)
        && !/\s/.test(password) // Disallow spaces
    );
};


// Authentication middleware
exports.authenticated = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(400).json({ message: "Bearer token required" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
   

    if (decoded.tokenType !== "user") {
      return res.status(403).json({ message: "Access denied. Not a user." });
    }

    const userExists = await User.findById(decoded.userId);
   
    if (!userExists) {
      return res.status(401).json({ message: "User not found" });
    }

    req.user = userExists;
    req.userId = decoded.userId;
    req.tokenType = decoded.tokenType;

    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};


exports.nurseAuthenticated = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(400).json({ message: "Bearer token required" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.tokenType !== "nurse") {
      return res.status(403).json({ message: "Access denied. Not a nurse." });
    }

    const nurseExists = await Nurse.findById(decoded.userId);
    if (!nurseExists) {
      return res.status(401).json({ message: "Nurse not found" });
    }

    req.nurse = nurseExists;
    req.nurseId = decoded.userId;
    req.tokenType = decoded.tokenType;

    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};



exports.isAdmin = async (req, res, next) => {
  try {
    if (!req.session.admin) {
      req.flash("error", "Please log in first");
      return res.redirect("/admin/login");
    }

    const { _id, role } = req.session.admin;

    let adminExists = null;

    // ✅ Check correct collection based on role
    if (role === "admin") {
      adminExists = await admin.findById(_id);
    } else if (role === "subadmin") {
      adminExists = await MultiAdmin.findById(_id);
    }

    if (!adminExists) {
      req.flash("error", "Unauthorized access");
      return res.redirect("/admin/login");
    }

    // ✅ Refresh session safely
    req.session.admin = {
      _id: adminExists._id,
      name: adminExists.name,
      email: adminExists.email,
      role
    };

    next();
  } catch (error) {
    console.error("Admin auth error:", error);
    req.flash("error", "Something went wrong");
    return res.redirect("/admin/login");
  }
};




 



exports.deleteFile = async (filePath) => {
  console.log("went to delete file");
  const FilePath = path.join(__dirname, "..", filePath);
  console.log(FilePath);
  try {
    await fs.access(FilePath);
    await fs.unlink(FilePath);
    console.log(`File deleted: ${FilePath}`);
  } catch (err) {
    if (err.code === "ENOENT") {
      console.log(`File not found: ${FilePath}`);
    } else {
      console.error(`Error deleting file: ${err}`);
    }
    return true;
  }
  return true;
};

exports.updateFileUpload = async (file, destination, oldFilePath) => {
  if (!file) return null;
  if (oldFilePath) {
    exports.deleteFile(oldFilePath);
  }
  return await exports.handleFileUpload(file, destination);
};

exports.handleFileUpload = async (file, destination) => {
  if (!file) return null;

  const extension = path.extname(file.name);
    // Add random number to make filename unique
  const uniqueSuffix = Math.round(Math.random() * 1e9);
  const filename = `${Date.now()}-${uniqueSuffix}${extension}`;
  // const filename = `${Date.now()}${extension}`;

  const uploadPath = path.join(
    __dirname,
    "..",
    "images",
    destination,
    filename
  );

  try {
    await file.mv(uploadPath);
    console.log(`File uploaded to ${uploadPath}`);
    return `/images/${destination}/${filename}`;
  } catch (err) {
    console.error(`Error uploading file: ${err}`);
    return null;
  }
};

exports. generateFormattedId = async () => {
    const lastUser = await User.findOne({ formattedId: { $exists: true } })
        .sort({ createdAt: -1 })
        .lean();

    let newIdNumber = 1;
    if (lastUser && lastUser.formattedId) {
        const match = lastUser.formattedId.match(/CP(\d+)/);
        if (match) {
            newIdNumber = parseInt(match[1]) + 1;
        }
    }

    return `CP${String(newIdNumber).padStart(6, '0')}`;
};





