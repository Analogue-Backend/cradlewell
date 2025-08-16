/**
 * @swagger
 * tags:
 *   name: User-Pause-Subscription
 *   description: APIs for pausing active subscriptions
 */

/**
 * @swagger
 * /user/pause-subscription/{subscriptionId}:
 *   post:
 *     summary: Pause a subscription for specific dates
 *     tags: [User-Pause-Subscription]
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
