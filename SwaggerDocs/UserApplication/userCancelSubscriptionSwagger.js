/**
 * @swagger
 * tags:
 *   name: User-Subscription
 *   description: APIs for subscription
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
 *         description: Cancellation request submitted
 *       400:
 *         description: Cancellation request already pending
 *       404:
 *         description: Subscription not found
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /user/subscription-status:
 *   get:
 *     summary: Get Subscription Status
 *     tags: [User-Subscription]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: Subscription Status Message
 *       400:
 *         description: Subscription has no expiry date
 *       404:
 *         description: No active Subscription found
 *       500:
 *         description: Server error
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
 *         description: Subscription ID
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
 *         description: Subscription paused successfully
 *       400:
 *         description: Invalid pause dates or already paused
 *       404:
 *         description: Subscription not found
 *       500:
 *         description: Server error
 */