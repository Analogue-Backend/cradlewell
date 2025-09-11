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
 *         description: |
 *           It can be any one of these responses:
 *           - Successfully retrieved checkout OTP
 *           - Response contains checkout OTP for the requested date
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Missing dateId
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Slot with the specified date not found
 *           - Date entry not found in slot
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Internal server error while fetching checkout OTP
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
 *         description: |
 *           It can be any one of these responses:
 *           - Successfully retrieved checkin OTP
 *           - Response contains checkin OTP for the requested date
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Missing dateId
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Slot with the specified date not found
 *           - Date entry not found in slot
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Internal server error while fetching checkin OTP
 */
