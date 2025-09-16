

/**
 * @swagger
 * tags:
 *   name: User-Slots
 *   description: Manage nurse slots, bookings, OTPs, and reviews
 */


/**
 * @swagger
 * /user/get-nurse-slots:
 *   get:
 *     summary: Get all nurse slots for the logged-in user (Not For Frontend Integration)
 *     tags: [User-Slots]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Successfully retrieved all nurse slots
 *           - Response contains an array of all slot assignments for the user
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - No slots found for the user
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Server error occurred while fetching nurse slots
 */

/**
 * @swagger
 * /user/your-today-bookings:
 *   get:
 *     summary: Get today's nurse bookings for the logged-in user
 *     tags: [User-Slots]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Successfully retrieved today's bookings
 *           - Response contains details of all slots booked for today including nurse info
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - No bookings found for today
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Server error occurred while fetching today's bookings
 */
