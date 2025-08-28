// Nurse-Auth

/**
 * @swagger
 * tags:
 *   name: Nurse-Auth
 *   description: Nurse authentication routes (login, OTP, resend)
 */

/**
 * @swagger
 * /nurse/login:
 *   post:
 *     summary: Nurse login with phone number (OTP will be sent)
 *     tags: [Nurse-Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phoneNumber
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 example: "9876543210"
 *     responses:
 *       200:
 *         description: OTP sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "OTP sent successfully"
 *                 token:
 *                   type: string
 *                   example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *                 otp:
 *                   type: string
 *                   example: "123456"
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Phone number is required
 *           - This phone number is already registered as a user
 *           - Invalid Phone Number Format
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /nurse/verify-otp:
 *   post:
 *     summary: Verify OTP to complete nurse login
 *     tags: [Nurse-Auth]
 *     security:
 *       - nurseAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - otp
 *             properties:
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: OTP sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "OTP verified"
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - OTP is required
 *           - Invalid format
 *       404:
 *         description: Nurse not found
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /nurse/resend-otp:
 *   post:
 *     summary: Resend OTP to nurse
 *     tags: [Nurse-Auth]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: OTP resent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "OTP resent"
 *       404:
 *         description: Nurse not found
 *       500:
 *         description: Internal server error
 */
