/**
 * @swagger
 * tags:
 *   name: User-Subscription
 *   description: APIs for subscription management, cancellation, and pausing
 */

/**
 * @swagger
 * /user/cancel-subscription:
 *   post:
 *     summary: Request subscription cancellation
 *     tags: [User-Subscription]
 *     security:
 *       - userAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - subscriptionId
 *             properties:
 *               subscriptionId:
 *                 type: string
 *                 description: ID of the subscription to cancel
 *             example:
 *               subscriptionId: "64d7f9b123abc67890def123"
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Cancellation request submitted
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Cancellation request already pending
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Subscription not found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Server error
 */

/**
 * @swagger
 * /user/subscription-status:
 *   get:
 *     summary: Get the current subscription status
 *     tags: [User-Subscription]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Subscription status message with days left
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Subscription has no expiry date
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - No active subscription found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Server error
 */

/**
 * @swagger
 * /user/pause-subscription/{subscriptionId}:
 *   post:
 *     summary: Pause a subscription for specific dates
 *     tags: [User-Subscription]
 *     security:
 *       - userAuth: []
 *     parameters:
 *       - in: path
 *         name: subscriptionId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the subscription
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - pauseDates
 *             properties:
 *               pauseDates:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: date
 *                 description: Dates to pause (max 3)
 *             example:
 *               pauseDates: ["2025-08-20", "2025-08-22"]
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Subscription paused successfully
 *           - Pause dates applied with new end date
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Pause dates are required
 *           - You can only pause up to 3 dates
 *           - No valid pause dates within subscription period
 *           - All provided dates are already paused
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Subscription not found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Server error
 */
