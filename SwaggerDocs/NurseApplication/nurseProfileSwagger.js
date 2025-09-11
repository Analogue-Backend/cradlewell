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
 *           description: Supporting documents (multiple allowed)
 *           items:
 *             type: string
 *             format: binary
 *         fullName:
 *           type: string
 *           example: Charan Yadav
 *         email:
 *           type: string
 *           format: email
 *           example: charan@analogue.com
 *         aadhaarNumber:
 *           type: string
 *           example: 123412341234
 *         gender:
 *           type: string
 *           enum: [Male, Female, Other]
 *           example: Male
 *         dob:
 *           type: string
 *           format: date
 *           example: 1990-05-14
 *         qualification:
 *           type: string
 *           example: B.Sc Nursing
 *         specialization:
 *           type: string
 *           example: Pediatrics
 *         experience:
 *           type: string
 *           example: 5 years
 *         preferredWorkingHours:
 *           type: string
 *           example: 4 hours
 *         address:
 *           type: string
 *           example: 123, Green Street, Bangalore
 *         time:
 *           type: string
 *           example: 10:00 AM - 03:00 PM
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
 *         description: Your details are submitted.
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *             - Validation error or missing required fields
 *             - Document is required
 *       401:
 *         description: Image is required.
 *       402:
 *         description: Error uploading image.
 *       403:
 *         description: Document is required.
 *       404:
 *         description: Nurse not found
 *       412:
 *         description: Error uploading document
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *             - Error creating profile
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
 *         example: 4 hours
 *     responses:
 *       200:
 *         description: Time slots retrieved successfully
 *       404:
 *         description: No time slots found for the given duration
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /nurse/edit-nurse-profile:
 *   patch:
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
 *         description: Profile updated successfully
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *             - Validation error or missing required fields
 *             - Image is required
 *       404:
 *         description: Nurse not found
 *       500:
 *         description: Error updating profile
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
 *         description: Nurse data retrieved successfully
 *       404:
 *         description: Nurse not found
 *       500:
 *         description: Error fetching nurse profile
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
 *       404:
 *         description: Nurse not found
 *       500:
 *         description: Internal server error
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
 *         description: Invalid document index
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *             - Nurse not found
 *             - No documents found for this nurse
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
 *         description: Summary data retrieved successfully
 *       500:
 *         description: Internal server error
 */
