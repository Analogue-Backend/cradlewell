/**
 * @swagger
 * tags:
 *   name: User-Slot-Change
 *   description: APIs for requesting slot change in subscriptions
 */

/**
 * @swagger
 * /user/slotchange-request:
 *   post:
 *     summary: Request a slot change
 *     tags: [User-Slot-Change]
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
 *               - newTimeSlot
 *             properties:
 *               subscriptionId:
 *                 type: string
 *                 description: ID of the subscription
 *               newTimeSlot:
 *                 type: string
 *                 description: New requested time slot
 *             example:
 *               subscriptionId: "64d7f9b123abc67890def123"
 *               newTimeSlot: "10:00 AM - 11:00 AM"
 *     responses:
 *       200:
 *         description: Slot change request submitted successfully
 *       400:
 *         description: Invalid request (e.g. same slot chosen)
 *       404:
 *         description: Subscription not found
 *       500:
 *         description: Server error
 */
