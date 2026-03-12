const bcrypt = require("bcrypt");
const moment = require('moment')
const Admin = require("../../Models/AdminModel");
const Booking = require("../../Models/Booking");
const User = require("../../Models/UserModel");
const Baby = require("../../Models/BabyModel");
const Nurse = require('../../Models/NurseModel');
const userSubscription = require('../../Models/UserSubscriptionModel')
const LeaveRequests = require("../../Models/leaveRequest")
const videoConsultationRequests = require("../../Models/videoConsultations")
const subscriptionDeleteRequests = require("../../Models/subscriptionDeleteRequests");
const slotChangeRequest = require("../../Models/SlotChangeRequest");
const BabyModel = require("../../Models/BabyModel");
const { sendPushNotification } = require("../../middlewares/notification");
const notificationModel = require("../../Models/notificationModel");
const UserSubscriptionModel = require("../../Models/UserSubscriptionModel");
const NurseModel = require("../../Models/NurseModel");
const SlotAssignmentModel = require("../../Models/SlotAssignmentModel");
const CarePackageModel = require("../../Models/CarePackageModel");

exports.dashboard = async function (req, res) {
  try {
    // Get all the counts
    const userCount = await User.countDocuments();
    const nurseCount = await Nurse.countDocuments({
      status: { $in: ["Active", "Assigned"] }
    });
    const babyCount = await BabyModel.countDocuments();
    const paidUserSubscriptionsCount = await userSubscription.countDocuments({ paymentStatus: "paid" });
    const pendingUserSubscriptionsCount = await userSubscription.countDocuments({ paymentStatus: "pending" });
    const kycRequests = await User.countDocuments({ "profile.kycStatus": "requested" });
    const kycVerifiedUsers = await User.countDocuments({ "profile.kycStatus": "accepted" }); // Accepted users
    const kycRejectedUsers = await User.countDocuments({ "profile.kycStatus": "rejected" }); // Rejected users
    const allUnapprovedNurse = await NurseModel.countDocuments({ isApproved: false });
    const casualLeaveRequestsCount = await LeaveRequests.countDocuments();
    const videoConsultationRequestsCount = await videoConsultationRequests.countDocuments();
    const subscriptionDeleteRequestsCount = await subscriptionDeleteRequests.countDocuments();
    const slotChangeRequestCount = await slotChangeRequest.countDocuments();

    const { name } = req.session.admin;

    const today = new Date();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(today.getDate() - 29);

    const visitsPerDay = await userSubscription.aggregate([
      {
        $match: { subscribedAt: { $gte: sevenDaysAgo } }
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$subscribedAt" } },
          count: { $sum: 1 }
        }
      },
      { $sort: { "_id": 1 } }
    ]);

    const subscriptionTypeCounts = await userSubscription.aggregate([
      {
        $group: {
          _id: "$isTrial",
          count: { $sum: 1 }
        }
      }
    ]);

    const carePackageCounts = await CarePackageModel.aggregate([
      {
        $lookup: {
          from: "usersubscriptions",
          localField: "_id",
          foreignField: "carePackageId",
          as: "subscriptions"
        }
      },
      {
        $project: {
          carePackageName: "$name",
          count: { $size: "$subscriptions" }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);
    const nurseCalendars = await Booking.aggregate([
      {
        $unwind: "$bookings"
      },
      {
        $group: {
          _id: "$nurseId",
          bookings: {
            $push: {
              date: "$bookings.date",
              timeSlot: "$bookings.timeSlot",
              status: "$bookings.status"
            }
          }
        }
      },
      {
        $lookup: {
          from: "nurses",
          localField: "_id",
          foreignField: "_id",
          as: "nurse"
        }
      },
      {
        $unwind: "$nurse"
      },
      {
        $project: {
          nurseId: "$_id",
          fullName: "$nurse.profile.fullName",
          image: "$nurse.profile.image",
          bookings: "$bookings"
        }
      },
      {
        $sort: { fullName: 1 }
      }
    ]);

    // Calculate nurse calendar stats
    let totalBookings = 0;
    let onLeave = 0;
    let activeBookings = 0;

    nurseCalendars.forEach(nurse => {
      totalBookings += nurse.bookings.length;
      nurse.bookings.forEach(booking => {
        if (booking.status === 'sick-leave' || booking.status === 'casual-leave' || booking.status === 'paused') {
          onLeave++;
        } else if (booking.status === 'booked') {
          activeBookings++;
        }
      });
    });

    // Get recent activity
    const recentUsers = await User.find().sort({ createdAt: -1 }).limit(1);
    const userRecentActivity = recentUsers.map(user => ({
      title: 'New User Registered',
      description: user.profile?.fullName || user.phoneNumber,
      icon: 'fas fa-user-plus',
      color: 'success',
      createdAt: user.createdAt
    }));

    const recentNurses = await Nurse.find().sort({ createdAt: -1 }).limit(1);
    const nurseRecentActivity = recentNurses.map(nurse => ({
      title: 'New Nurse Registered',
      description: nurse.profile?.fullName || nurse.phoneNumber,
      icon: 'fas fa-user-nurse',
      color: 'primary',
      createdAt: nurse.createdAt
    }));

    const recentNurseLeaveRequests = await LeaveRequests.find()
      .sort({ createdAt: -1 })
      .limit(1)
      .populate('nurseId', 'profile.fullName');

    const nurseLeaveRecentActivity = recentNurseLeaveRequests.map(leave => ({
      title: leave.type === 'sick' ? 'Nurse Sick Leave Request' : 'Nurse Casual Leave Request',
      description: leave.nurseId?.profile?.fullName || 'Nurse',
      icon: leave.type === 'sick' ? 'fas fa-notes-medical' : 'fas fa-umbrella-beach',
      color: leave.type === 'sick' ? 'danger' : 'warning',
      createdAt: leave.createdAt
    }));

    const recentSubscriptions = await userSubscription.find()
      .sort({ createdAt: -1 })
      .limit(1)
      .populate('userId', 'profile.fullName')
      .populate('carePackageId', 'name');

    const subscriptionsRecentActivity = recentSubscriptions.map(userSubscriptions => ({
      title: `${userSubscriptions.userId?.profile?.fullName || 'User'} subscribed to `,
      description: `${userSubscriptions.carePackageId?.name || 'a package'}`,
      icon: 'fas fa-clipboard-list',
      color: 'info',
      createdAt: userSubscriptions.createdAt
    }));

    const videoConsultationRequest = await videoConsultationRequests.find()
      .sort({ createdAt: -1 })
      .limit(1)
      .populate('userId', 'profile.fullName');

    const videoRecentActivity = videoConsultationRequest.map(videoConsultationRequest => ({
      title: 'Video Consultation Request',
      description: videoConsultationRequest.userId?.profile?.fullName || '',
      icon: 'fas fa-video',
      color: 'primary',
      createdAt: videoConsultationRequest.createdAt
    }));

    const SlotChangesrequests = await slotChangeRequest.find()
      .sort({ createdAt: -1 })
      .limit(1)
      .populate('userId', 'profile.fullName');

    const slotChangeRecentActivity = SlotChangesrequests.map(slotChangeRequest => ({
      title: 'Slot Change Request',
      description: slotChangeRequest.userId?.profile?.fullName || '',
      icon: 'fas fa-clock-rotate-left',
      color: 'warning',
      createdAt: slotChangeRequest.createdAt
    }));

    let recentActivity = [
      ...userRecentActivity,
      ...nurseRecentActivity,
      ...subscriptionsRecentActivity,
      ...videoRecentActivity,
      ...slotChangeRecentActivity,
      ...nurseLeaveRecentActivity
    ];

    recentActivity.sort((a, b) => b.createdAt - a.createdAt);

    // Render the dashboard with all data
    return res.render('dashboard', {
      userCount,
      nurseCount,
      babyCount,
      paidUserSubscriptionsCount,
      pendingUserSubscriptionsCount,
      kycRequests,
      kycVerifiedUsers,
      kycRejectedUsers,
      casualLeaveRequestsCount,
      videoConsultationRequestsCount,
      subscriptionDeleteRequestsCount,
      slotChangeRequestCount,
      allUnapprovedNurse,
      name,
      dailyVisitsJSON: JSON.stringify(visitsPerDay),
      recentActivity,
      nurseCalendars: JSON.parse(JSON.stringify(nurseCalendars)), // Ensure it's a plain object
      totalBookings,
      onLeave,
      // regularCount,
      // trialCount,
      carePackageCounts,
      activeBookings,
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
    const adminId = req.session.admin._id;
    const adminExists = await Admin.findById(adminId);

    if (!adminExists) {
      req.flash("error", "Admin not found");
      return res.redirect("/admin/dashboard");
    }

    return res.render("admin", {
      admin: adminExists,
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
    const { name, email, password, mobile } = req.body;
    console.log("Updating admin profile with data:", { name, email, password, mobile });
    const adminExists = await Admin.findById(adminId);
    if (!adminExists) {
      req.flash("error", "Admin not found");
      return res.redirect("/admin/dashboard");
    }

    if (adminExists.email !== email) {
      const existingByEmail = await Admin.findOne({ email });
      if (existingByEmail) {
        req.flash("error", "Email already exists");
        return res.redirect("/admin/adminProfile");
      }
      adminExists.email = email || adminExists.email;
    }
    adminExists.name = name || adminExists.name;
    adminExists.mobile = mobile || adminExists.mobile;

    if (password && password.trim().length > 0) {
      adminExists.password = password;
    }
    //hello
    await adminExists.save();
    req.flash("success", "Profile updated successfully");
    return res.redirect("/admin/adminProfile");

  } catch (error) {
    console.error("Update profile error:", error);
    req.flash("error", "Internal server error");
    return res.redirect("/admin/dashboard");
  }
};



exports.getUser = async (req, res) => {
  try {

    const users = await User.find()
      .sort({ createdAt: -1 })
      .lean();

    const userIds = users.map(u => u._id);

    const subscriptions = await UserSubscriptionModel.find({
      userId: { $in: userIds }
    })
      .populate("carePackageId", "name duration")
      .populate("babyId", "name")
      .sort({ createdAt: -1 })
      .lean();

    const subscriptionsMap = {};

    subscriptions.forEach(sub => {

      const isExpired = sub.endDate && new Date(sub.endDate) < new Date();

      let status = "inactive";

      if (sub.paymentStatus === "paid") {
        status = isExpired ? "expired" : "active";
      }

      if (sub.paymentStatus === "pending") {
        status = "pending";
      }

      if (sub.paymentStatus === "cancelled") {
        status = "cancelled";
      }

      if (!subscriptionsMap[sub.userId]) {
        subscriptionsMap[sub.userId] = [];
      }

      subscriptionsMap[sub.userId].push({
        ...sub,
        subscriptionStatus: status
      });

    });

    const usersWithSubscriptions = users.map(user => {

      const userSubs = subscriptionsMap[user._id] || [];

      let userStatus = "inactive";

      if (userSubs.some(s => s.subscriptionStatus === "active")) {
        userStatus = "active";
      }
      else if (userSubs.some(s => s.subscriptionStatus === "pending")) {
        userStatus = "pending";
      }
      else if (userSubs.some(s => s.subscriptionStatus === "expired")) {
        userStatus = "expired";
      }

      return {
        ...user,
        _id: user._id.toString(),
        subscriptions: userSubs,
        subscriptionStatus: userStatus
      };

    });

    return res.render("allUsers", {
      users: usersWithSubscriptions,
      success: req.flash("success"),
      error: req.flash("error")
    });

  } catch (error) {
    console.error("getUser Error:", error);
    req.flash("error", "Internal server error");
    return res.redirect("/admin/dashboard");
  }
};




exports.getUserSubscription = async (req, res) => {
  try {
    const { userId } = req.params;

    const subscription = await UserSubscriptionModel.findOne({
      userId,
      paymentStatus: "paid"
    })
      .populate("carePackageId", "name duration")
      .lean()
      .sort({ createdAt: -1 });

    if (!subscription) {
      return res.json({ success: false, message: "No active subscription" });
    }

    return res.json({
      success: true,
      subscription: {
        packageName: subscription.carePackageId?.name,
        duration: subscription.duration,
        startDate: subscription.startDate,
        endDate: subscription.endDate,
        amountPaid: subscription.amountPaid,
      }
    });
  } catch (error) {
    console.error("getUserSubscription error:", error);
    return res.json({ success: false, message: "Server error" });
  }
};


exports.viewUserBabies = async (req, res) => {
  try {
    const userId = req.params.userId;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).render("404", { message: "User not found" });
    }

    const babies = await Baby.find({ userId });

    // ✅ Get only PAID subscriptions
    const subscriptions = await UserSubscriptionModel.find({
      userId,
      paymentStatus: "paid" // or isPaid: true based on your schema
    })
      .populate("babyId")
      .populate("carePackageId");

    const subscriptionIds = subscriptions.map((sub) => sub._id);

    const slotAssignments = await SlotAssignmentModel.find({
      subscriptionId: { $in: subscriptionIds }
    }).populate("dates.primaryNurse");

    res.render("userBabies", {
      user,
      babies,
      subscriptions,
      slotAssignments
    });

  } catch (error) {
    console.error("viewUserBabies error:", error);
    res.status(500).render("500", {
      message: "Server error",
      error: error.message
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

    let title = "KYC Verification Update";
    let body = "";

    if (action === "accept") {
      user.profile.kycStatus = "accepted";
      body = "Your KYC has been verified successfully ";
    } else if (action === "reject") {
      user.profile.kycStatus = "rejected";
      body = "Your KYC verification has been rejected . Please update your details.";
    } else {
      user.profile.kycStatus = "pending";
      body = "Your KYC is still pending .";
    }

    await user.save();

    // ✅ Push notification
    if (user.fcmToken && user.fcmTokenType) {
      const response = await sendPushNotification(
        user._id,
        user.fcmToken,
        user.fcmTokenType,
        title,
        body,
        { type: "kyc", action }
      );

      await notificationModel.create({
        title,
        body,
        recipients: [
          {
            userId: user._id,
            fcmToken: user.fcmToken,
            fcmTokenType: user.fcmTokenType,
            responseId: response.responseId || null,
            read: false,
          },
        ],
        status: response.success ? "sent" : "failed",
        type: "kyc",
      });
    }

    if (action === "accept") {
      req.flash("success", `KYC accepted successfully for ${user.profile.fullName}`);
      return res.redirect("/admin/allUsers");
    } else if (action === "reject") {
      req.flash("success", `KYC rejected successfully for ${user.profile.fullName}`);
      return res.redirect("/admin/rejectedKycUsers");
    } else {
      req.flash("success", `KYC status set to pending for ${user.profile.fullName}`);
      return res.redirect("/admin/kyc-verification");
    }
  } catch (err) {
    console.error(err);
    req.flash("error", "Something went wrong");
    res.redirect("/admin/allUsers");
  }
};


exports.getNurse = async (req, res) => {
  try {
    const nurse = await NurseModel.find({ isApproved: false }).lean().sort({ createdAt: -1 });
    return res.render("allUnapprovedNurse", {
      nurse,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    req.flash("error", "Internal server error");
    return res.redirect("admin/dashboard");
  }
};


exports.approveNurse = async (req, res) => {
  try {
    const nurseId = req.params.nurseId;
    const formattedNurseId = await exports.generateFormattedNurseId();

    const nurse = await NurseModel.findByIdAndUpdate(
      nurseId,
      {
        isApproved: true,
        formattedNurseId,
        status: "Active",
      },
      { new: true }
    );

    if (!nurse) {
      req.flash("error", "Nurse not found");
      return res.redirect("/admin/allUnapprovedNurses");
    }

    // =====================================================
    // 🔔 SEND PUSH NOTIFICATION (Same structure as your code)
    // =====================================================
    if (nurse?.fcmToken && nurse?.fcmTokenType) {
      const title = "🎉 Account Approved";
      const body = `Hi ${nurse.name || "Nurse"}, your account has been approved. You can now start accepting bookings.`;

      const response = await sendPushNotification(
        nurse._id,
        nurse.fcmToken,
        nurse.fcmTokenType,
        title,
        body,
        {
          type: "accountApproved",
          role: "nurse",
        }
      );

      await notificationModel.create({
        title,
        body,
        recipients: [
          {
            userId: nurse._id,
            fcmToken: nurse.fcmToken,
            fcmTokenType: nurse.fcmTokenType,
            responseId: response.responseId || null,
            read: false,
          },
        ],
        status: response.success ? "sent" : "failed",
        type: "accountApproved",
      });
    }

    // Flash message + redirect
    req.flash("success", "Nurse approved successfully");
    return res.redirect("/admin/allUnapprovedNurses");

  } catch (error) {
    console.error(error);
    req.flash("error", "Failed to approve nurse");
    return res.redirect("/admin/allUnapprovedNurses");
  }
};
exports.updateUserStatus = async (req, res) => {
  try {
    const userId = req.params.userId;
    const userExists = await User.findById(userId);
    if (!userExists) {
      req.flash("error", "User not found");
      return res.redirect("/admin/allUsers");
    }
    const newStatus = !userExists.isActive
    if (newStatus === false) {
      const activeSubscription = await UserSubscriptionModel.findOne({
        userId,
        paymentStatus: "paid",
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() }
      });
      if (activeSubscription) {
        req.flash("error", "Cannot deactivate — active subscription found for this User");
        return res.redirect("/admin/allUsers");
      }
    }
    userExists.isActive = newStatus;
    await userExists.save();
    req.flash("success", `User is now ${newStatus ? "Active" : "Inactive"}`);
    return res.redirect("/admin/allUsers");
  } catch (error) {
    console.log("updateUserStatus error:", error);
    req.flash("error", "Internal server error");
    return res.redirect("/admin/allUsers");
  }
};







exports.generateFormattedNurseId = async () => {
  const lastNurse = await NurseModel.findOne({ formattedNurseId: { $exists: true } })
    .sort({ formattedNurseId: -1 })
    .lean();

  let newIdNumber = 1;

  if (lastNurse && lastNurse.formattedNurseId) {
    const match = lastNurse.formattedNurseId.match(/CW-NUR-(\d+)/);
    if (match) {
      newIdNumber = parseInt(match[1]) + 1;
    }
  }

  return `CW-NUR-${String(newIdNumber).padStart(3, "0")}`;
};


