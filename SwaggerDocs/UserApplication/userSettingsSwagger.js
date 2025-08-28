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
 *           - No active plan found
 *           - Subscription details not found
 *           - Subscription has expired
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Server error
 */
