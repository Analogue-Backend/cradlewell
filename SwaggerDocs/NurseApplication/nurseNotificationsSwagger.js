/**
 * @swagger
 * tags:
 *   name: Nurse-Notifications
 *   description: APIs related to nurse notifications
 */

/**
 * @swagger
 * /nurse/nurse-notifications:
 *   get:
 *     summary: Get Nurse Related Notifications
 *     tags: [Nurse-Notifications]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Notifications fetched successfully
 *       400:
 *         description: Invalid userId
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *             - No notifications found
 *       500:
 *         description: Server error
 */
