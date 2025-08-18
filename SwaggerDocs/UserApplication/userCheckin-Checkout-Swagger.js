/**
 * @swagger
 * tags:
 *   name: User-Checkin-Checkout
 *   description: Manage nurse slots, bookings, OTPs, and reviews
 */

/**
 * @swagger
 * /user/get-checkout-otp/{dateId}:
 *   get:
 *     summary: Get checkout OTP for a specific booking date
 *     tags: [User-Checkin-Checkout]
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
 *     tags: [User-Checkin-Checkout]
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
