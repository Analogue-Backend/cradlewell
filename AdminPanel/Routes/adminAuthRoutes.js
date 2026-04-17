const router = require("express").Router();
const adminAuthController = require("../../AdminPanel/Controllers/adminAuthController");
const adminController = require("../../AdminPanel/Controllers/adminController");
const carePackageController = require('../../AdminPanel/Controllers/carePackageController');
const homeBannersControllers = require('../../AdminPanel/Controllers/homeBannersController');
const yogaController = require("../../AdminPanel/Controllers/yogaController")
const nurseController = require("../../AdminPanel/Controllers/nurseController")
const subscriptionsController = require("../../AdminPanel/Controllers/subscriptionsController");
const SickLeaveRequestsController = require("../Controllers/LeaveRequestsController");
const settingsController = require('../../AdminPanel/Controllers/settingsController');
const nurseSettingsController = require('../../AdminPanel/Controllers/nurseSettingsController');
const videoConsultations = require("../../AdminPanel/Controllers/videoConsultationRequests");
const cancelSubscriptionRequests = require("../../AdminPanel/Controllers/cancelSubscriptionRequests");
const slotChangeRequestsController = require("../../AdminPanel/Controllers/slotChangeRequests");
const calander = require("../../AdminPanel/Controllers/calander")
const { isAdmin ,onlySuperAdmin} = require("../../middlewares/auth");
const testController = require("../Controllers/testController");
const deleteAccount = require("../../AdminPanel/Controllers/deleteAccountRequests");
const reportController = require("../../AdminPanel/Controllers/reportController");
const reviewController = require("../../AdminPanel/Controllers/reviewController");
const adminNotificationController = require("../Controllers/adminNotificationController");
const doctorsController = require("../../AdminPanel/Controllers/doctorsController")
const settings = require("../../AdminPanel/Controllers/settings");
const multiAdminController = require("../../AdminPanel/Controllers/adminManagementController")
const generalLeaveController = require("../../AdminPanel/Controllers/nurseGeneralLeaveController")



router
  .post("/register-admin", adminAuthController.registerAdmin)
  .get("/login", adminAuthController.index)
  .post("/loginpost", adminAuthController.loginAdmin)
  .get("/logout", adminAuthController.logout)
  .get("/forgot-password", adminAuthController.forgotPasswordPage)
  .post('/sendgeneratedpassword', adminAuthController.sendGeneratedPassword)
//  .get("/otp", adminAuthController.otpGet)
//  .post('/verifyotp', adminAuthController.verifyOtp)
//  .get('/updatePassword', adminAuthController.updatePasswordGet)
//  .post('/updatepassword', adminAuthController.updatePasswordPost)


// --- Admin ---
router
  .get("/dashboard", isAdmin, adminController.dashboard)
  .get("/adminprofile", isAdmin, adminController.adminProfile)
  .post("/updateProfile/:id", isAdmin, adminController.updateProfile)

  .get("/allUsers", isAdmin, adminController.getUser)
  .get("/allUnapprovedNurses", isAdmin, adminController.getNurse)
  .post("/nurse/:nurseId/approve", isAdmin, adminController.approveNurse)
  .get("/user/:userId/subscription", isAdmin, adminController.getUserSubscription)
  .get("/users/status/:userId", adminController.updateUserStatus)


  .get("/user/:userId", isAdmin, adminController.viewUserBabies);



router.post("/verify-kyc", isAdmin, adminController.updateKycStatus);
router.patch("/care-packages/:packageId/toggle", isAdmin, carePackageController.toggleCarePackage);

// --- Care Packages ---
router
  .get("/care-packages", isAdmin, carePackageController.getAllCarePackages)
  .get("/care-packages/add", isAdmin, carePackageController.getAddCarePackage)
  .post("/care-packages/save", isAdmin, carePackageController.saveCarePackage)
  .get("/care-packages/edit/:id", isAdmin, carePackageController.getEditCarePackage)
  .get("/care-packages/delete/:id", isAdmin, carePackageController.deleteCarePackage);

// --- Home Banners ---
router
  .get("/homeBanners", isAdmin, homeBannersControllers.getAllHomeBanners)
  .post("/homeBanners/add", isAdmin, homeBannersControllers.addHomeBanner)
  .post("/updateBanners/:id", isAdmin, homeBannersControllers.updateHomeBanner)
  .get("/homeBanners/delete/:bannerId", isAdmin, homeBannersControllers.deleteHomeBanners);


// --- Yoga Sessions ---
router.get('/yoga-sessions', isAdmin, yogaController.getAllSessions)
  .post('/yoga-sessions/add', isAdmin, yogaController.addSession)
  .post('/yoga-sessions/update', isAdmin, yogaController.updateSession)
  .get('/yoga-sessions/delete/:id', isAdmin, yogaController.deleteSession)
  .post('/care-packages/:packageId/toggle-yoga', isAdmin, yogaController.toggleYogaSession)



router.get('/allNurse', isAdmin, nurseController.getNurse)
router.post('/toggle-nurse-status/:id', isAdmin, nurseController.toggleNurseStatus)
router.get('/allSubscriptions', isAdmin, subscriptionsController.getAllSubscriptions)
router.get("/subscription/:id", isAdmin, subscriptionsController.viewSubscriptionAndAssignNurse);
router.post("/subscription/assign-nurse/:id", isAdmin, subscriptionsController.assignNurseToSlot);
router.get("/available-nurses", isAdmin, subscriptionsController.getAvailableNurses);
router.get("/subscription/:id/emergency-replace", isAdmin, subscriptionsController.getEmergencyReplace);
router.post("/subscription/:id/emergency-replace", isAdmin, subscriptionsController.processEmergencyReplace);
router.get("/Nurse/:id", isAdmin, nurseController.viewNurseDetails)


//usersettings
router.get('/settings', settingsController.allSettings)
  .get("/support", settingsController.supportDetails)
  .get("/fee", settingsController.fee)
  .post("/updatesettings", settingsController.updateSettings)
  .get("/PrivacyPolicies", settings.allSettings)
  .post("/updatesettings/:id", settings.updateSettings);


//nursesettings
router.get("/nursesettings", nurseSettingsController.nurseAllSettings);
router.get('/nursesupport', nurseSettingsController.nurseSupportDetails);
router.post('/updatenursesettings', nurseSettingsController.updateNurseSettings);



router.get('/videoConsultationRequests', isAdmin, videoConsultations.getAllVideoConsultationRequests)
router.post(
  "/video-consultations/approve/:id",
  isAdmin, // 
  videoConsultations.approveVideoConsultation
);
router.post('/video-consultations/reject/:id', isAdmin, videoConsultations.rejectVideoConsultation);
router.post('/video-consultations/delete/:id', videoConsultations.deleteVideoConsultation);
router.get('/cancelSubscriptionRequests', isAdmin, cancelSubscriptionRequests.getCancelSubscriptionRequests);
router.post("/cancel-subscription/:id/approve", isAdmin, cancelSubscriptionRequests.approveRequest);
router.post("/cancel-subscription/:id/reject", isAdmin, cancelSubscriptionRequests.rejectRequest);



router.get('/slotChangeRequests', isAdmin, slotChangeRequestsController.getSlotChangeRequests);
router.post('/slotChangeRequests/approve/:requestId', isAdmin, slotChangeRequestsController.approveSlotChange);
router.post('/slotChangeRequests/reject/:requestId', isAdmin, slotChangeRequestsController.rejectSlotChange);

// casual leaves
router.get('/leaveRequests', isAdmin, SickLeaveRequestsController.getCasualLeaveRequests);
router.post('/deleteleaveRequests/:casualLeaveRequestId', isAdmin, SickLeaveRequestsController.rejectCasualLeaveRequest);
router.post("/casual-leave-requests/approve/:leaveRequestId", isAdmin, SickLeaveRequestsController.approveLeaveRequest)
router.get("/casual-leave-requests/available-nurses/:slotId/:dateId", isAdmin, SickLeaveRequestsController.getAvailableNursesForCasualLeave
);


//sick leave requests
router.get("/sick-leave", isAdmin, SickLeaveRequestsController.getSickLeaveRequests);
router.get("/deleteSickleaveRequests/:sickLeaveRequestId", isAdmin, SickLeaveRequestsController.deleteSickLeaveRequest);
router.post("/sick-leave-requests/approve/:leaveRequestId", isAdmin, SickLeaveRequestsController.approveSickLeaveRequest);
router.get("/sick-leave-requests/available-nurses/:slotId/:dateId", isAdmin, SickLeaveRequestsController.getAvailableNursesForSickLeave);

router.get("/nurses/calendar", isAdmin, calander.getNurseCalander);


// Video Consultation Slots Routes
router.get('/videoConsultationSlots', isAdmin, videoConsultations.getVideoConsultationSlots);
router.post('/videoConsultationSlots', isAdmin, videoConsultations.createVideoConsultationSlots);
router.post('/updateVideoConsultationSlots', isAdmin, videoConsultations.updateVideoConsultationSlots);
router.post('/deleteVideoConsultationSlots', isAdmin, videoConsultations.deleteVideoConsultationSlots);
router.get('/deleteAccounts', isAdmin, deleteAccount.getAllDeleteAccount)
router.get('/deleteAccounts/:deleteAccountId', isAdmin, deleteAccount.deleteAccountModelDelete)

router.get('/notifications', isAdmin, adminAuthController.renderNotificationsPage)
router.post('/send-notification', isAdmin, adminAuthController.sendNotifications)


router.get("/test", testController.renderTestPage)
router.get("/nurseReport", isAdmin, reportController.getDailyNurseReport);
router.get("/nurseReviews", isAdmin, reviewController.displayReviews);


router.get('/allnotifications', isAdmin, adminNotificationController.renderAllNotifications)
router.get('/allnotifications/:id', isAdmin, adminNotificationController.markNotificationAsRead)
router.get('/deletenotification/:id', isAdmin, adminNotificationController.deleteNotification)

router.get("/doctors", isAdmin,doctorsController.getAllDoctors);
router.post("/doctors/add",isAdmin, doctorsController.addDoctor);
router.post("/doctors/update",isAdmin, doctorsController.updateDoctor);
router.get("/doctors/delete/:id", isAdmin,doctorsController.deleteDoctor);
router.post("/doctors/toggle-status/:id",isAdmin,doctorsController.toggleDoctorStatus);
router.get("/specializations", isAdmin ,doctorsController.allSpecializations);

// specialization routes
router.post("/specializations/add",isAdmin, doctorsController.addSpecialization);
router.post("/specializations/update",isAdmin, doctorsController.updateSpecialization);
router.get("/specializations/delete/:id",isAdmin, doctorsController.deleteSpecialization);



router.get("/admins",isAdmin, multiAdminController.renderAdminsPage);
router.post("/admins/add", isAdmin,multiAdminController.addAdmin);
router.post("/admins/edit/:id",isAdmin, multiAdminController.editAdmin);
router.get("/admins/delete/:id",isAdmin, multiAdminController.deleteAdmin);
router.post(
  "/admins/reset-password",
  multiAdminController.resetAdminPassword);

router.get("/nurse-general-leaves", generalLeaveController.getAllGeneralLeaves);
router.post("/nurse-general-leaves/approve/:leaveId",generalLeaveController.approveGeneralLeave);
router.post("/nurse-general-leaves/reject/:leaveId", generalLeaveController.rejectGeneralLeave);


module.exports = router;
