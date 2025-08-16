

// User Nurse Slot  APIs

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
 *     summary: Get all nurse slots for the logged-in user
 *     tags: [User-Slots]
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
 *     tags: [User-Slots]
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

