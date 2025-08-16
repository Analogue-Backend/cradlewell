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
 *               dateId:
 *                 type: string
 *                 description: ID of the specific date entry in the slot
 *               reviewText:
 *                 type: string
 *                 description: Review content provided by the nurse
 *             example:
 *               subscriptionId: "64f1c2f5a93b7d001234abcd"
 *               dateId: "64f1c2f5a93b7d001234efgh"
 *               reviewText: "The baby was very cooperative during the session."
 *     responses:
 *       200:
 *         description: Review added successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: You are successfully submitted!
 *       400:
 *         description: Missing required fields or review already exists
 *       404:
 *         description: Slot, date, or user not found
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
 *         description: Successfully fetched nurse's average rating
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
 *         description: Nurse ID missing in request
 *       404:
 *         description: No reviews found for this nurse
 *       500:
 *         description: Internal server error
 */
