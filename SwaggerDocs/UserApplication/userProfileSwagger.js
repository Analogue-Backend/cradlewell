// User Profile
/**
 * @swagger
 * tags:
 *   name: User-Profile
 *   description: User profile management by nurses
 */

/**
 * @swagger
 * /user/create-profile:
 *   post:
 *     summary: Submit user's KYC profile
 *     tags: [User-Profile]
 *     security:
 *       - userAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - fullName
 *               - emergencyContactNumber
 *               - aadharCardPanCard
 *               - address
 *               - email
 *             properties:
 *               fullName:
 *                 type: string
 *               emergencyContactNumber:
 *                 type: string
 *               aadharCardPanCard:
 *                 type: string
 *               address:
 *                 type: string
 *               email:
 *                 type: string
 *           example:
 *             fullName: "Charan Yadav"
 *             emergencyContactNumber: "9876543210"
 *             aadharCardPanCard: "A1B2C3D4E5"
 *             address: "456, Lakeview Colony, Hyderabad"
 *             email: "charan.yadav@analogue.com"
 *     responses:
 *       200:
 *         description: Profile submitted successfully
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: "Profile submitted successfully"
 *       400:
 *         description: Validation error
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /user/get-profile:
 *   get:
 *     summary: Get the logged-in user's profile
 *     tags: [User-Profile]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: Profile fetched successfully
 *         content:
 *           application/json:
 *             example:
 *               fullName: "Charan Yadav"
 *               email: "charan.yadav@example.com"
 *               emergencyContactNumber: "9876543210"
 *               aadharCardPanCard: "A1B2C3D4E5"
 *               address: "456, Lakeview Colony, Hyderabad"
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /user/kyc-status:
 *   get:
 *     summary: Check if user's KYC is verified
 *     tags: [User-Profile]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: KYC status message
 *         content:
 *           application/json:
 *             example:
 *               kycVerified: true
 *               message: "KYC has been verified"
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /user/set-kyc-slot:
 *   post:
 *     summary: Book a KYC verification slot
 *     tags: [User-Profile]
 *     security:
 *       - userAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - kycVerificationDate
 *               - kycTimeSlot
 *             properties:
 *               kycVerificationDate:
 *                 type: string
 *                 format: date
 *               kycTimeSlot:
 *                 type: string
 *           example:
 *             kycVerificationDate: "2025-08-10"
 *             kycTimeSlot: "10:30 AM"
 *     responses:
 *       200:
 *         description: Slot booked successfully
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: "Slot booked for 2025-08-10 at 10:30 AM"
 *       400:
 *         description: Missing fields or already verified
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /user/all-packages:
 *   get:
 *     summary: Get list of all care packages
 *     tags: [User-Profile]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: Array of care packages
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   name:
 *                     type: string
 *                   price:
 *                     type: number
 *                   features:
 *                     type: array
 *                     items:
 *                       type: string
 *             example:
 *               - name: "Newborn Essentials"
 *                 price: 1999
 *                 features:
 *                   - "Vaccination tracking"
 *                   - "24x7 nurse consultation"
 *                   - "Digital growth charts"
 *               - name: "Full Care Plan"
 *                 price: 4999
 *                 features:
 *                   - "All newborn features"
 *                   - "KYC Home Visit"
 *                   - "Pediatrician visits"
 *                   - "Emergency support"
 *       500:
 *         description: Server error
 */
