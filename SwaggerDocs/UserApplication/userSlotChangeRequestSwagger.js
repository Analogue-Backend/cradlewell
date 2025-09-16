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
 *         description: |
 *           It can be any one of these responses:
 *           - Slot change request submitted for admin approval
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Invalid request (e.g., same slot chosen)
 *           - New slot is same as current slot
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Subscription not found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Server error
 */
