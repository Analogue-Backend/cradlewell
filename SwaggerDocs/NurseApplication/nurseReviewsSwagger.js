/**
 * @swagger
 * tags:
 *   name: Nurse-Review
 *   description: APIs related to nurse reviews
 */

/**
 * @swagger
 * /nurse/add-user-review:
 *   post:
 *     summary: Add a review for a user by nurse
 *     tags: [Nurse-Review]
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
 *               - reviewText
 *             properties:
 *               subscriptionId:
 *                 type: string
 *                 description: Subscription ID linked to the slot
 *                 example: "64f1c2f5a93b7d001234abcd"
 *               dateId:
 *                 type: string
 *                 description: ID of the specific date entry in the slot
 *                 example: "64f1c2f5a93b7d001234efgh"
 *               reviewText:
 *                 type: string
 *                 description: Review content provided by the nurse
 *                 example: "The baby Parent Anwar was Rude"
 *     responses:
 *       200:
 *         description: Review successfully submitted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: You are successfully submitted!
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Missing required fields
 *           - Review already exists for this date
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - User not found
 *           - Date not found
 *           - Slot not found
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /nurse/get-nurse-reviews:
 *   get:
 *     summary: Get average rating for a nurse
 *     tags: [Nurse-Review]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Successfully fetched nurse's reviews
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 averageRating:
 *                   type: string
 *                   description: Average rating (2 decimal places)
 *                   example: "4.25"
 *       400:
 *         description: Nurse ID is required
 *       404:
 *         description: No reviews found for this nurse
 *       500:
 *         description: Internal server error
 */
