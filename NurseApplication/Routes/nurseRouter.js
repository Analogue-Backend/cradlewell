const express = require("express");
const nurseAuthController = require("../../NurseApplication/Controllers/nurseAuthController");
const nurseController = require("../../NurseApplication/Controllers/nurseController")
const nurseSlotsController = require("../../NurseApplication/Controllers/nurseSlotsController")
const { nurseAuthenticated } = require("../../middlewares/auth");
const forceCheckinsController = require("../../NurseApplication/Controllers/forceCheckinsController")
const leaveRequestController = require("../../NurseApplication/Controllers/leaveRequestController");
const reviewsController = require("../../NurseApplication/Controllers/reviewsController");
const nurseAttendanceController = require("../../NurseApplication/Controllers/nurseAttendanceController");
const SettingsController = require("../../NurseApplication/Controllers/settingsController")
const notificationController = require("../../NurseApplication/Controllers/notificationController")
const applyGeneralLeaveController = require("../../NurseApplication/Controllers/applyGeneralLeave")
const router = express.Router();

// --- Nurse Login & OTP Routes ---
router
 .post("/login", nurseAuthController.login) 
 .post("/verify-otp", nurseAuthenticated, nurseAuthController.otpVerification) 
 .post("/resend-otp", nurseAuthenticated, nurseAuthController.resendOtp); 

 router
 .post("/create-nurse-profile",nurseAuthenticated,nurseController.createNurseProfile)
 .put("/edit-nurse-profile",nurseAuthenticated,nurseController.editNurseProfile)
 .get("/get-nurse",nurseAuthenticated,nurseController.getNurseProfile)
 .get("/get-nurse-docs",nurseAuthenticated,nurseController.getNurseDocuments)
 .post("/delete-nurse-docs",nurseAuthenticated,nurseController.deleteNurseDocument)
 .get("/summery-card",nurseAuthenticated,nurseSlotsController.getSummaryCard)
 .get("/get-today-slots",nurseAuthenticated,nurseSlotsController.getTodaysSlots)
 .get("/get-tommorow-slots",nurseAuthenticated,nurseSlotsController.getTomorrowSlots)
 .get("/get-upcomming-slots",nurseAuthenticated,nurseSlotsController.getUpcomingSlots)
 .get("/get-past-slots",nurseAuthenticated,nurseSlotsController.getPreviousSlots)
 .post("/check-in",nurseAuthenticated,nurseSlotsController.validateCheckInOtp)
 .post("/check-out",nurseAuthenticated,nurseSlotsController.validateCheckoutOtp)
 .post("/generate-checkout-otp",nurseAuthenticated,nurseSlotsController.generateCheckoutOtp)
 .post("/force-checkin",nurseAuthenticated,forceCheckinsController.forceCheckin)
 .post("/force-checkout",nurseAuthenticated,forceCheckinsController.forceCheckOut)
 .post("/add-user-review",nurseAuthenticated,reviewsController.addReviewToUser)
 .get("/get-nurse-reviews",nurseAuthenticated,reviewsController.getNurseReviews)
 .post("/apply-sick-leave",nurseAuthenticated,leaveRequestController.applySickLeave)
 .post("/apply-causal-leave",nurseAuthenticated,leaveRequestController.applyCasualLeave)
 .get("/attendance", nurseAuthenticated, nurseAttendanceController.getAttendance)
 .get("/get-nurse-tomorrow-reminders", nurseAuthenticated, nurseAttendanceController.getNurseTomorrowReminders)
 .get("/get-settings", SettingsController.getNeedHelp)
 .get("/get-sos-number",SettingsController.getSosNumber)
 .get("/get-policies",SettingsController.getSettings)
 .get("/get-nurse-leaves",nurseAuthenticated,nurseAttendanceController.getNurseLeavesHistory)
 .get("/nurse-notifications",nurseAuthenticated,notificationController.getNotificationsByUser)
 .put("/notifications/:notificationId",nurseAuthenticated,notificationController.markNotificationAsRead)

 .post("/resend-checkout",nurseAuthenticated,nurseSlotsController.resendCheckoutOtp)
 .post("/apply-general-leave",nurseAuthenticated,applyGeneralLeaveController.applyGeneralLeave)
 .get("/get-general-leaves",nurseAuthenticated,applyGeneralLeaveController.getMyGeneralLeaves);

 
module.exports = router;

