

// User Nurse Slot & Review APIs

/**
 * @swagger
 * tags:
 *   name: User-Checkout-Slots-Reviews
 *   description: Manage nurse slots, bookings, OTPs, and reviews
 */

/**
 * @swagger
 * /user/get-nurse-slots:
 *   get:
 *     summary: Get all nurse slots for the logged-in user
 *     tags: [User-Checkout-Slots-Reviews]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: Successfully retrieved all nurse slots
 *       404:
 *         description: No slots found for the user
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /user/your-today-bookings:
 *   get:
 *     summary: Get today's nurse bookings for the logged-in user
 *     tags: [User-Checkout-Slots-Reviews]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: Successfully retrieved today's bookings
 *       404:
 *         description: No bookings found for today
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /user/get-checkout-otp/{dateId}:
 *   get:
 *     summary: Get checkout OTP for a specific booking date
 *     tags: [User-Checkout-Slots-Reviews]
 *     security:
 *       - userAuth: []
 *     parameters:
 *       - in: path
 *         name: dateId
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the date entry in the booking
 *     responses:
 *       200:
 *         description: Successfully retrieved checkout OTP
 *       400:
 *         description: Missing dateId
 *       404:
 *         description: Slot or date not found
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /user/get-checkin-otp/{dateId}:
 *   get:
 *     summary: Get checkin OTP for a specific booking date
 *     tags: [User-Checkout-Slots-Reviews]
 *     security:
 *       - userAuth: []
 *     parameters:
 *       - in: path
 *         name: dateId
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the date entry in the booking
 *     responses:
 *       200:
 *         description: Successfully retrieved checkin OTP
 *       400:
 *         description: Missing dateId
 *       404:
 *         description: Slot or date not found
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /user/add-review/{slotAssignmentId}/{dateId}:
 *   post:
 *     summary: Submit a review for a nurse booking
 *     tags: [User-Checkout-Slots-Reviews]
 *     security:
 *       - userAuth: []
 *     parameters:
 *       - in: path
 *         name: slotAssignmentId
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the slot assignment
 *       - in: path
 *         name: dateId
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the date entry in the booking
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - rating
 *               - reviewText
 *             properties:
 *               rating:
 *                 type: number
 *                 description: Rating out of 5
 *               reviewText:
 *                 type: string
 *                 description: Text review for the booking
 *           example:
 *             rating: 1.5
 *             reviewText: "The nurse was very rude and worst."
 *     responses:
 *       200:
 *         description: Review submitted successfully
 *       400:
 *         description: Missing required fields
 *       404:
 *         description: SlotAssignment or date not found
 *       500:
 *         description: Server error
 */
