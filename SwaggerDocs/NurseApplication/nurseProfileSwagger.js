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
 * /nurse/getNurseDocumnets:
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
 *       500:
 *         description: Internal server error while fetching today’s slots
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
 *       500:
 *         description: Internal server error while fetching tomorrow’s slots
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
 *       500:
 *         description: Internal server error while fetching tomorrow’s slots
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
 *       500:
 *         description: Internal server error while fetching tomorrow’s slots
 */



//phase 2 implementation for nurse routes 
/**
 * @swagger
 * tags:
 *   name: Nurse-Checkout
 *   description: Nurse profile, slot, and document management
 */


/**
 * @swagger
 * /nurse/check-in:
 *   post:
 *     summary: Validate nurse check-in using OTP
 *     description: 
 *       Validates the OTP for a nurse's check-in.  
 *       If the check-in is more than 10 minutes early or late, a reason must be provided.  
 *       Updates the slot entry with check-in time and early/late flags.
 *     tags: [Nurse-Checkout]
 *     security:
 *       - nurseAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - subscriptionId
 *               - dateId
 *               - otp
 *             properties:
 *               subscriptionId:
 *                 type: string
 *                 description: ID of the subscription
 *                 example: "64d4a0b5678abc1234ef5678"
 *               dateId:
 *                 type: string
 *                 description: ID of the date entry in the slot assignment
 *                 example: "64d4a0c9876def1234ab5678"
 *               otp:
 *                 type: string
 *                 description: OTP for check-in verification
 *                 example: "482913"
 *               earlyReason:
 *                 type: string
 *                 description: Reason for early check-in (required if more than 10 minutes early)
 *                 example: "Patient requested early start due to urgent need."
 *               lateReason:
 *                 type: string
 *                 description: Reason for late check-in (required if more than 10 minutes late)
 *                 example: "Traffic jam on the way to patient's home."
 *     responses:
 *       200:
 *         description: Check-in successful
 *       400:
 *         description: Missing parameters
 *       401:
 *         description: Invalid OTP
 *       403:
 *         description: Early or late check-in detected but no reason provided
 *       404:
 *         description: Slot or date entry not found
 *       409:
 *         description: Already checked in
 *       500:
 *         description: Internal server error
 */


/**
 * @swagger
 * /nurse/check-out: 
 *   post:
 *     summary: Validate OTP for nurse checkout
 *     description: Validates the OTP entered by a nurse at the time of checkout, detects early/late checkout, and records reasons if necessary.
 *     tags: [Nurse-Checkout]
 *     security:
 *       - nurseAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - subscriptionId
 *               - dateId
 *               - otp
 *             properties:
 *               subscriptionId:
 *                 type: string
 *                 description: The subscription ID assigned to the nurse's slot
 *                 example: "64d9c2f1b8f3c2a7d29e4d12"
 *               dateId:
 *                 type: string
 *                 description: The ID of the date entry for which checkout is being done
 *                 example: "64d9c350b8f3c2a7d29e4d25"
 *               otp:
 *                 type: string
 *                 description: The OTP provided for checkout verification
 *                 example: "987654"
 *               earlyReason:
 *                 type: string
 *                 description: Reason for early checkout (required if checkout is more than 10 minutes before slot end time)
 *                 example: "Patient discharged early"
 *               lateReason:
 *                 type: string
 *                 description: Reason for late checkout (required if checkout is more than 10 minutes after slot end time)
 *                 example: "Extended care due to patient condition"
 *     responses:
 *       200:
 *         description: Checkout successful
 *       400:
 *         description: Missing required parameters
 *       401:
 *         description: Invalid OTP provided
 *       403:
 *         description: Early or late checkout without reason
 *       404:
 *         description: Slot or date entry not found
 *       409:
 *         description: Already checked out
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /nurse/generate-checkout-otp:
 *   post:
 *     summary: Generate a checkout OTP for a specific date in a nurse's slot assignment
 *     description: This endpoint generates and stores an OTP for nurse checkout for a given date in the slot assignment.
 *     tags: [Nurse-Checkout]
 *     security:
 *       - nurseAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - dateId
 *             properties:
 *               dateId:
 *                 type: string
 *                 description: The ObjectId of the date subdocument in the slot assignment.
 *                 example: "64d8c8b2a85c6f3b6f94d3e1"
 *     responses:
 *       200:
 *         description: Checkout OTP successfully generated.
 *       400:
 *         description: Missing dateId in request body.
 *       404:
 *         description: Slot assignment or date entry not found.
 *   
 *       500:
 *         description: Internal server error
 *   
 */
/**
 * @swagger
 * /nurse/force-checkin:
 *   post:
 *     summary: Force check-in for a nurse slot
 *     description: Allows a nurse to perform a forced check-in with selfie, location, and slot details.
 *     tags: [Nurse-Checkout]
 *     security:
 *       - nurseAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - subscriptionId
 *               - dateId
 *               - latitude
 *               - longitude
 *               - selfie
 *             properties:
 *               subscriptionId:
 *                 type: string
 *                 example: "64d9c3e2a5f4b3a3a1234567"
 *               dateId:
 *                 type: string
 *                 example: "64da1234b3f4e2a5c3456789"
 *               latitude:
 *                 type: number
 *                 example: 19.076
 *               longitude:
 *                 type: number
 *                 example: 72.8777
 *               selfie:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Force check-in successful
 *       400:
 *         description: Missing required fields
 *       404:
 *         description: Slot or date not found
 *       409:
 *         description: Already checked in
 *       500:
 *         description: Selfie upload failed or server error
 */

/**
 * @swagger
 * /nurse/apply-sick-leave:
 *   post:
 *     summary: Apply sick leave for a slot
 *     description: Allows a nurse to mark themselves as on sick leave for a scheduled slot. Must be applied at least 2 hours before the slot starts, and only if a backup nurse is available.
 *     tags: [Nurse-Checkout]
 *     security:
 *       - nurseAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - subscriptionId
 *               - dateId
 *             properties:
 *               subscriptionId:
 *                 type: string
 *                 example: "64d9c3e2a5f4b3a3a1234567"
 *               dateId:
 *                 type: string
 *                 example: "64da1234b3f4e2a5c3456789"
 *     responses:
 *       200:
 *         description: Sick leave applied successfully
 *       400:
 *         description: Invalid request
 *       404:
 *         description: Slot or date not found
 *       500:
 *         description: Internal server error
 */
