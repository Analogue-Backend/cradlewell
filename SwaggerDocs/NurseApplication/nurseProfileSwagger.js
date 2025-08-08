//Nurse-Profile
/**
 * @swagger
 * tags:
 *   name: Nurse-Profile
 *   description: Nurse profile, slot, and document management
 */


/**
 * @swagger
 * components:
 *   schemas:
 *     NurseProfile:
 *       type: object
 *       required:
 *         - fullName
 *         - email
 *         - aadhaarNumber
 *         - gender
 *         - dob
 *         - qualification
 *         - specialization
 *         - experience
 *         - preferredWorkingHours
 *         - address
 *         - time
 *       properties:
 *         image:
 *           type: string
 *           format: binary
 *           description: Profile photo
 *         document:
 *           type: array
 *           items:
 *             type: string
 *             format: binary
 *           description: Supporting documents (multiple allowed)
 *         fullName:
 *           type: string
 *           example: "Charan Yadav"
 *         email:
 *           type: string
 *           format: email
 *           example: "charan@analogue.com"
 *         aadhaarNumber:
 *           type: string
 *           example: "123412341234"
 *         gender:
 *           type: string
 *           enum: [Male, Female, Other]
 *         dob:
 *           type: string
 *           format: date
 *           example: "14/05/1990"
 *         qualification:
 *           type: string
 *           example: "B.Sc Nursing"
 *         specialization:
 *           type: string
 *           example: "Pediatrics"
 *         experience:
 *           type: string
 *           example: "5 years"
 *         preferredWorkingHours:
 *           type: string
 *           example: "4 hours"
 *         address:
 *           type: string
 *           example: "123, Green Street, Bangalore"
 *         time:
 *           type: string
 *           example: "10:00 AM"
 */


/**
 * @swagger
 * /nurse/create-nurse-profile:
 *   post:
 *     summary: Create nurse profile
 *     tags: [Nurse-Profile]
 *     security:
 *       - nurseAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/NurseProfile'
 *     responses:
 *       200:
 *         description: Nurse profile created successfully
 */

/**
 * @swagger
 * /nurse/get-time-slots/{preferredWorkingHours}:
 *   get:
 *     summary: Get available time slots based on preferred working hours
 *     tags: [Nurse-Profile]
 *     security:
 *       - nurseAuth: []
 *     parameters:
 *       - in: path
 *         name: preferredWorkingHours
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Time slots retrieved successfully
 */

/**
 * @swagger
 * /nurse/edit-nurse-profile:
 *   post:
 *     summary: Edit nurse profile
 *     tags: [Nurse-Profile]
 *     security:
 *       - nurseAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/NurseProfile'
 *     responses:
 *       200:
 *         description: Nurse profile updated successfully
 */

/**
 * @swagger
 * /nurse/get-nurse:
 *   post:
 *     summary: Get nurse profile data
 *     tags: [Nurse-Profile]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Nurse data retrieved
 */

/**
 * @swagger
 * /nurse/getNurseDocumnets:
 *   get:
 *     summary: Get uploaded nurse documents
 *     tags: [Nurse-Profile]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Documents retrieved successfully
 */

/**
 * @swagger
 * /nurse/summery-card:
 *   get:
 *     summary: Get nurse summary card data
 *     tags: [Nurse-Profile]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Summary data retrieved
 */

/**
 * @swagger
 * /nurse/get-today-slots:
 *   get:
 *     summary: Get today’s assigned slots for nurse
 *     tags: [Nurse-Profile]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Today’s slots retrieved
 */

/**
 * @swagger
 * /nurse/get-tommorow-slots:
 *   get:
 *     summary: Get tomorrow’s assigned slots for nurse
 *     tags: [Nurse-Profile]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Tomorrow’s slots retrieved
 */

/**
 * @swagger
 * /nurse/get-upcomming-slots:
 *   get:
 *     summary: Get upcoming slots for nurse
 *     tags: [Nurse-Profile]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Upcoming slots retrieved
 */

/**
 * @swagger
 * /nurse/get-past-slots:
 *   get:
 *     summary: Get past slots for nurse
 *     tags: [Nurse-Profile]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Past slots retrieved
 */
