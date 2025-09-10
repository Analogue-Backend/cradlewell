/**
 * @swagger
 * tags:
 *   name: Nurse-Leave-Request
 *   description: Nurse profile, slot, and document management
 */

/**
 * @swagger
 * /nurse/apply-sick-leave:
 *   post:
 *     summary: Apply sick leave for a slot
 *     tags: [Nurse-Leave-Request]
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
 *             properties:
 *               subscriptionId:
 *                 type: string
 *                 example: "64d9c3e2a5f4b3a3a1234567"
 *               dateId:
 *                 type: string
 *                 example: "64da1234b3f4e2a5c3456789"
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Sick leave applied successfully
 *           - No backup nurse available. Sick leave request sent to Admin.
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Missing required fileds
 *           - Sick leave cannot be applied after check-in or check-out is completed.
 *           - Cannot apply sick leave after the slot has started.
 *           - Sick leave can only be applied at least 2 hours before the slot starts.
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Slot not found
 *           - Date not found
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /nurse/apply-causal-leave:
 *   post:
 *     summary: Apply casual leave for a slot
 *     tags: [Nurse-Leave-Request]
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
 *               - reason
 *             properties:
 *               subscriptionId:
 *                 type: string
 *                 example: "64d9c3e2a5f4b3a3a1234567"
 *               dateId:
 *                 type: string
 *                 example: "64da1234b3f4e2a5c3456789"
 *               reason:
 *                 type: string
 *                 example: "Today we have our Ganesh Immersion.So I'm applying for a leave today."
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Casual leave applied successfully
 *           - No backup nurse available to assign for this slot.Request send to Admin
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Invalid request
 *           - Slot not found
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Date not found
 *           - Slot not found
 *       500:
 *         description: Internal server error
 */


/**
 * @swagger
 * /nurse/get-nurse-leaves:
 *   get:
 *     summary: get list of nurse leaves
 *     tags: [Nurse-Leave-Request]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Nurse leaves fetched
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Nurse ID is required
 *       500:
 *         description: Failed to fetch nurse leaves history
 */