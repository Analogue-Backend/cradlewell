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
 *         description: Sick leave applied successfully
 *       400:
 *         description: Invalid request
 *       404:
 *         description: Slot or date not found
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
 *                 example: "Tomorrow My Collegue Jagadeesh Marriage"
 *     responses:
 *       200:
 *         description: Casual leave applied successfully
 *       400:
 *         description: Invalid request
 *       404:
 *         description: Slot or date not found
 *       500:
 *         description: Internal server error
 */
