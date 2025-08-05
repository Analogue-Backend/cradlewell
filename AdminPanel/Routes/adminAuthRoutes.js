const router = require("express").Router();
const adminAuthController = require("../../AdminPanel/Controllers/adminAuthController");
const adminController = require("../../AdminPanel/Controllers/adminController");
const carePackageController = require('../../AdminPanel/Controllers/carePackageController');
const homeBannersControllers = require('../../AdminPanel/Controllers/homeBannersController');
const yogaController = require("../../AdminPanel/Controllers/yogaController")
const nurseController = require("../../AdminPanel/Controllers/nurseController")
const subscriptionsController = require("../../AdminPanel/Controllers/subscriptionsController");
const SickLeaveRequestsController = require("../Controllers/LeaveRequestsController");
// --- Auth ---
router
  .post("/register-admin", adminAuthController.registerAdmin)
  .get("/login", adminAuthController.index)
  .post("/loginpost", adminAuthController.loginAdmin)
  .get("/logout", adminAuthController.logout)
  .get("/forgot-password", adminAuthController.forgotPasswordPage);

// --- Admin ---
router
  .get("/dashboard", adminController.dashboard)
  .get("/adminprofile", adminController.adminProfile)
  .get("/kycRequests",adminController.getKycRequests)
  .get("/allUsers", adminController.getUser)
  .get("/user/:userId", adminController.viewUserBabies);



router.post("/verify-kyc", adminController.updateKycStatus);


// --- Care Packages ---
router
  .get("/care-packages", carePackageController.getAllCarePackages)
  .get("/care-packages/add", carePackageController.getAddCarePackage)
  .post("/care-packages/save", carePackageController.saveCarePackage)
  .get("/care-packages/edit/:id", carePackageController.getEditCarePackage)
  .get("/care-packages/delete/:id", carePackageController.deleteCarePackage);

// --- Home Banners ---
router
  .get("/homeBanners", homeBannersControllers.getAllHomeBanners)
  .post("/homeBanners/add", homeBannersControllers.addHomeBanner)
  .get("/homeBanners/delete/:bannerId", homeBannersControllers.deleteHomeBanners);

// --- Yoga Sessions ---
router.get('/yoga-sessions', yogaController.getAllSessions)
  .post('/yoga-sessions/add', yogaController.addSession)
  .post('/yoga-sessions/update', yogaController.updateSession)
  .get('/yoga-sessions/delete/:id', yogaController.deleteSession)
  .patch('/care-packages/:packageId/toggle-yoga',yogaController.toggleYogaSession)
  

  router.get('/allNurse',nurseController.getNurse)

  router.get('/allSubscriptions',subscriptionsController.getAllSubscriptions)

  router.get("/subscription/:id", subscriptionsController.viewSubscriptionAndAssignNurse);
  router.post("/subscription/assign-nurse/:id", subscriptionsController.assignNurseToSlot);
  router.get("/available-nurses", subscriptionsController.getAvailableNurses);
  router.get("/Nurse/:id",nurseController.viewNurseDetails)
  router.get("/sick-leave", SickLeaveRequestsController.getSickLeaveRequests);

module.exports = router;
