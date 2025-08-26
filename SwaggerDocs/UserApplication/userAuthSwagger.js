// Auth
/**
 * @swagger
 * tags:
 *   name: User-Auth
 *   description: User authentication APIs
 */

/**
 * @swagger
 * /user/login:
 *   post:
 *     summary: Request login OTP using phone number
 *     tags: [User-Auth]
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
 *         description: OTP sent and token issued
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 token:
 *                   type: string
 *                 otp:
 *                   type: string
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Phone Number is required
 *           - Invalid phone number
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Internal Server Error
 */

/**
 * @swagger
 * /user/verify-otp:
 *   post:
 *     summary: Verify received OTP
 *     tags: [User-Auth]
 *     security:
 *       - userAuth: []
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
 *                 example: "1234"
 *     responses:
 *       200:
 *         description: OTP verified successfully
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - OTP is required
 *           - Please Enter valid OTP
 *           - User Otp already verified
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - User not found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Internal Server Error
 */

/**
 * @swagger
 * /user/resend-otp:
 *   post:
 *     summary: Resend OTP to the user
 *     tags: [User-Auth]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: OTP resent successfully
 *       401:
 *         description: |
 *           It can be any one of these responses:
 *           - Token is required
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - User not found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Internal Server Error
 */

/**
 * @swagger
 * /user/logout:
 *   post:
 *     summary: Log out user and clear session
 *     tags: [User-Auth]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: User logged out successfully
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - User not logged in
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - User not found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Internal Server Error
 */
