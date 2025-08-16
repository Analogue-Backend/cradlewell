/**
 * @swagger
 * tags:
 *   name: User-Cancel-Subscription
 *   description: APIs for requesting subscription cancellation
 */

/**
 * @swagger
 * /user/cancel-subscription:
 *   post:
 *     summary: Request subscription cancellation
 *     tags: [User-Cancel-Subscription]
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
