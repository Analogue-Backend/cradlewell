/**
 * @swagger
 * tags:
 *   name: User-Notifications
 *   description: Endpoints for User Notifications related APIs
 */
/**
 * @swagger
 * /user/user-notifications:
 *   get:
 *     summary: Get User Notifications
 *     tags: [User-Notifications]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Notifications fetched successfully
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Invalid userId
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Server error
 */
/**
 * @swagger
 * /user/delete-notifications/{notificationId}:
 *   delete:
 *     summary: Delete Notifications based on Notification Id
 *     tags: [User-Notifications]
 *     security:
 *       - userAuth: []
 *     parameters:
 *       - in: path
 *         name: notificationId
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the notification to delete
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Notification deleted successfully
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Invalid userId
 *           - Invalid notificationId
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Notification not found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Server Error
 */
/**
 * @swagger
 * /user/notifications:
 *   patch:
 *     summary: Mark All notifications as Read 
 *     tags: [User-Notifications]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - All notifications marked as read for this user
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Invalid userId
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Server error
 */

