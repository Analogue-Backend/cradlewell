/**
 * @swagger
 * tags:
 *   name: User-Settings
 *   description: Endpoints for application settings, help, yoga access and current plan
 */

/**
 * @swagger
 * /user/get-settings:
 *   get:
 *     summary: Get application settings
 *     tags: [User-Settings]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Settings fetched successfully
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Settings not found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Server error
 */

/**
 * @swagger
 * /user/get-needhelp:
 *   get:
 *     summary: Get support and help contacts
 *     tags: [User-Settings]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Support details fetched successfully
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Settings not found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Server error
 */

/**
 * @swagger
 * /user/yoga-access:
 *   get:
 *     summary: Check yoga session access
 *     tags: [User-Settings]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Yoga access granted with sessions
 *           - Yoga access granted but no upcoming sessions
 *       403:
 *         description: |
 *           It can be any one of these responses:
 *           - No active subscription found
 *           - Yoga not available in your package
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Server error
 */

/**
 * @swagger
 * /user/user-current-plan:
 *   get:
 *     summary: Get user's current subscription plan
 *     tags: [User-Settings]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Current plan details fetched successfully
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - No subscriptions found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Failed to fetch subscription status
 */

/**
 * @swagger
 * /user/delete-account:
 *   post:
 *     summary: Delete the Account
 *     tags: [User-Settings]
 *     security:
 *       - userAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - reason
 *             properties:
 *               reason:
 *                 type: string
 *                 description: Reason for the User Account Deletion
 *             example:
 *               reason: "Deleting the Account as I didn't like the CareCradle Application"
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Account and related data deleted successfully
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Reason is required
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - User not found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Internal server error
 */
