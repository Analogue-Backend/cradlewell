// Nurse-Profile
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
 *           example: "10:00 AM - 03:00 PM"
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
 *       400:
 *         description: Validation error or missing required fields
 *       404:
 *         description: Nurse not found
 *       500:
 *         description: Internal server error while creating profile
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
 *       404:
 *         description: No time slots found for the given duration
 *       500:
 *         description: Internal server error while fetching time slots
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
 *       400:
 *         description: Validation error or missing required fields
 *       404:
 *         description: Nurse not found
 *       500:
 *         description: Internal server error while updating profile
 */

/**
 * @swagger
 * /nurse/get-nurse:
 *   get:
 *     summary: Get nurse profile data
 *     tags: [Nurse-Profile]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Nurse data retrieved
 *       404:
 *         description: Nurse not found
 *       500:
 *         description: Internal server error while fetching nurse profile
 */

/**
 * @swagger
 * /nurse/get-nurse-docs:
 *   get:
 *     summary: Get uploaded nurse documents
 *     tags: [Nurse-Profile]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Documents retrieved successfully
 *       400:
 *         description: Nurse not found
 *       500:
 *         description: Internal server error while fetching documents
 */
/**
 * @swagger
 * /nurse/delete-nurse-docs:
 *   post:
 *     summary: Delete a nurse's document by index
 *     tags: [Nurse-Profile]
 *     security:
 *       - nurseAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - documentIndex
 *             properties:
 *               documentIndex:
 *                 type: integer
 *                 description: Index of the document to delete from nurse's profile
 *             example:
 *               documentIndex: 1
 *     responses:
 *       200:
 *         description: Document deleted successfully
 *       400:
 *         description: Invalid request (missing or invalid index)
 *       404:
 *         description: Nurse or document not found
 *       500:
 *         description: Error deleting document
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
 *       500:
 *         description: Internal server error while fetching summary card
 */

