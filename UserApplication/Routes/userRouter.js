const express = require('express');
const userAuthController = require("../../UserApplication/Controllers/userAuthController");
const userController = require('../../UserApplication/Controllers/userController');
const babyController = require("../../UserApplication/Controllers/babyController");
const paymentController = require("../../UserApplication/Controllers/paymentController");
const nurseController = require("../../UserApplication/Controllers/nurseController")
const settingsController = require("../../UserApplication/Controllers/settingsController");
const { authenticated } = require('../../middlewares/auth');
const videoConsultation  = require('../Controllers/videoConsultations');
const cancelSubscription = require('../Controllers/cancelSubscription');
const slotChangeRequest = require('../Controllers/slotChangeRequests');
const pauseSubscription  = require('../Controllers/pauseSubscription');
const VideoConsultationSlots = require("../Controllers/videoConsultationTimeSlots");
const  deleteAccount  = require('../Controllers/deleteAccountController');
const nurseVisitController = require("../Controllers/nurseVisitController")
const notificationController = require("../Controllers/notificationController");
const router = express.Router();

// --- Auth ---
router
  .post("/login", userAuthController.login)
  .post("/verify-otp", authenticated, userAuthController.otpVerification)
  .post("/resend-otp", authenticated, userAuthController.resendOtp)
  .post("/logout", authenticated, userAuthController.logout);

// --- User Profile ---
router
  .post("/create-profile", authenticated, userController.upsertProfile)
  .get("/get-profile", authenticated, userController.getUserProfile)
  .get("/kyc-status", authenticated, userController.checkKycVerificationStatus)
  .post("/set-kyc-slot",authenticated,userController.setKycSlot)
  .get("/get-home-banners", authenticated, userController.getHomeBanners)
  .get("/all-packages", authenticated, userController.getAllCarePackages)
  .get("/care-packages/:id/slots", authenticated,userController.getCarePackageSlots)
  .get("/care-package/:id",authenticated,cancelSubscription.getSpecilization);


// --- Baby ---
router
  .post("/add-baby", authenticated, babyController.addBaby)
  .get("/user-babies", authenticated, babyController.getUserBabies)
  .get("/baby/:id", authenticated, babyController.getBabyById)
  .put('/baby/edit/:id', authenticated, babyController.editBaby)
  .get('/health-tags',authenticated, babyController.getAllReviewTags)
  .delete('/baby/delete/:id', authenticated, babyController.deleteBaby);


// --- Payment ---
router
  .post("/subscribe-to-package", authenticated, paymentController.subscribeToPackage)
  .post("/verify-payment", authenticated, paymentController.verifySubscriptionPayment)
  .get("/user-subscription-status",authenticated,paymentController.getSubscriptionStatus)
  .get("/paused-dates/:subscriptionId", authenticated, paymentController.getPausedDays)
  .post("/update-nurse-visit",authenticated,nurseVisitController.updateNurseVisit);
  

  router
    .get("/get-nurse-slots",authenticated,nurseController.getAllUserSlots)// not for integration
    .get("/your-today-bookings",authenticated,nurseController.getTodaysUserNurseBooking)
    .get("/get-checkout-otp/:dateId",authenticated,nurseController.getCheckOutOtp)
    .get("/get-checkin-otp/:dateId",authenticated,nurseController.getCheckInOtp)
    .post("/add-review/:dateId",authenticated,nurseController.giveReview)
    .get("/get-nurse-ratings",authenticated,nurseController.getNurseReviews);

    router
    .get("/get-settings", settingsController.getSettings)
    .get("/get-needhelp", authenticated, settingsController.getNeedHelp)
    .get("/yoga-access", authenticated, settingsController.getYogaAccess)
    .get("/user-current-plan", authenticated, settingsController.getCurrentPlans);

    router
    .post("/enroll-videoconsultation", authenticated, videoConsultation.makeVideoConsultation)
    .post("/cancel-videoconsultation",authenticated,videoConsultation.cancelVideoConsultation)
    .get("/video-consultation-requests", authenticated, videoConsultation.getUserVideoConsultations)
    .post("/cancel-subscription", authenticated, cancelSubscription.requestCancelSubscription)
    .get("/subscription-status", authenticated, cancelSubscription.getSubscriptionStatus)
    .post("/slotchange-request", authenticated, slotChangeRequest.requestSlotChange)
    .post("/pause-subscription/:subscriptionId", authenticated, pauseSubscription.pauseSubscription)
    .post("/video-consultation-slots",VideoConsultationSlots.getVideoConsultationSlots)
    .post("/delete-account",authenticated,deleteAccount.deleteAccount)
    .get("/user-notifications",authenticated,notificationController.getNotificationsByUser)
    .delete("/delete-notifications/:notificationId",authenticated,notificationController.deleteNotification)
    .patch("/notifications",authenticated , notificationController.markAllNotificationsAsRead);


module.exports = router;
