
// phase 2 implementation for nurse routes

/**
 * @swagger
 * tags:
 *   name: Nurse-Checkin-Checkout
 *   description: Nurse profile, slot, and document management
 */

/**
 * @swagger
 * /nurse/check-in:
 *   post:
 *     summary: Validate nurse check-in using OTP
 *     tags: [Nurse-Checkin-Checkout]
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
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - No matching slot found for this nurse.
 *           - Date entry not found.
 *       201:
 *         description: |
 *           It can be any one of these responses:
 *           - Early check-in detected.Please provide a reason.
 *       202:
 *         description: |
 *           It can be any one of these responses:
 *           - Late check-in detected.Please provide a reason.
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
 *     tags: [Nurse-Checkin-Checkout]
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
 *         description: Missing parameters
 *       401:
 *         description: Invalid OTP
 *       201:
 *         description: |
 *           It can be any one of these responses:
 *           - Early checkout detected.Please provide a earlyReason
 *       202:
 *         description: |
 *           It can be any one of these responses:
 *           - Late checkout detected.Please provide a lateReason.
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Slot not found
 *           - Date entry not found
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
 *     tags: [Nurse-Checkin-Checkout]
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
 *         description: Checkout OTP generated.
 *       400:
 *         description: Missing dateId.
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Slot or date entry not found.
 *           - Date entry not found in slot.
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /nurse/force-checkin:
 *   post:
 *     summary: Force check-in for a nurse slot
 *     tags: [Nurse-Checkin-Checkout]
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
 *         description: |
 *           It can be any one of these responses:
 *           - Slot not found
 *           - Date not found
 *       409:
 *         description: Already checked in
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Selfie upload failed 
 *           - Internal Server Error
 */

/**
 * @swagger
 * /nurse/force-checkout:
 *   post:
 *     summary: Force check-out for a nurse slot
 *     tags: [Nurse-Checkin-Checkout]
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
 *         description: Force check-out successful
 *       400:
 *         description: Missing required fields
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Slot not found
 *           - Date not found
 *           - User not found for this subscription.
 *       409:
 *         description: Already checked out
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Selfie upload failed 
 *           - Internal Server Error
 */

/**
 * @swagger
 * /nurse/resend-checkout:
 *   post:
 *     summary: Resend Checkout OTP for Nurse Checkout
 *     tags: [Nurse-Checkin-Checkout]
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
 *         description: Checkout OTP resent to user.
 *       400:
 *         description: Missing dateId or subscriptionId
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - slot or date entry not found.
 *           - Date entry not found in slot.
 *           - User not found for this subscription.
 *       409:
 *         description: Already checked out.
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Internal server error
 */