/**
 * @swagger
 * tags:
 *   name: User-Reviews
 *   description: Manage nurse slots, bookings, OTPs, and reviews
 */

/**
 * @swagger
 * /user/add-review/{dateId}:
 *   post:
 *     summary: Submit a review for a nurse booking
 *     tags: [User-Reviews]
 *     security:
 *       - userAuth: []
 *     parameters:
 *       - in: path
 *         name: dateId
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the booking date to review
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
 *                 example: 4.5
 *               reviewText:
 *                 type: string
 *                 description: Text review for the booking
 *                 example: "The nurse was professional and punctual."
 *     responses:
 *       200:
 *         description: Review submitted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Review submitted successfully.
 *       400:
 *         description: Missing required fields
 *       404:
 *         description: SlotAssignment or date not found
 *       500:
 *         description: Internal server error
 */

