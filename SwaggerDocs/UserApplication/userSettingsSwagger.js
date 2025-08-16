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
 *         description: Settings fetched successfully
 *         content:
 *           application/json:
 *             example:
 *               aboutUs: "Welcome to our healthcare platform."
 *               termsAndConditions: "Users must follow our policies..."
 *               privacyPolicy: "We respect your privacy..."
 *       404:
 *         description: Settings not found
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: "Settings not found"
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: "Server error"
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
 *         description: Support details fetched successfully
 *         content:
 *           application/json:
 *             example:
 *               emailSupport: "support@care.com"
 *               contactSupport: "+91 9876543210"
 *               emergencyHotline: "108"
 *       404:
 *         description: Settings not found
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: "Settings not found"
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: "Server error"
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
 *         description: Yoga access granted
 *         content:
 *           application/json:
 *             examples:
 *               withSessions:
 *                 summary: Access granted with sessions
 *                 value:
 *                   success: true
 *                   message: "Yoga access granted"
 *                   sessions:
 *                     - _id: "66c1a97b1a3e2c001a9d2345"
 *                       date: "2025-08-20"
 *                       startTime: "07:00"
 *                       endTime: "08:00"
 *                       topic: "Morning Yoga"
 *               noSessions:
 *                 summary: Access granted but no sessions
 *                 value:
 *                   success: true
 *                   message: "Yoga access granted but no upcoming sessions"
 *                   sessions: []
 *       403:
 *         description: No active subscription or yoga not included in plan
 *         content:
 *           application/json:
 *             examples:
 *               noSubscription:
 *                 value:
 *                   success: false
 *                   message: "No active subscription found"
 *               notAvailable:
 *                 value:
 *                   success: false
 *                   message: "Yoga not available in your package"
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: "Server error"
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
 *         description: Current plan details fetched successfully
 *         content:
 *           application/json:
 *             example:
 *               packageName: "Premium Care Package"
 *               timeSlot: "09:00 AM - 11:00 AM"
 *               daysLeft: 12
 *               subscriptionId: "66c1abef1a3e2c001a9d3456"
 *               price: "₹4999"
 *               status: "Active"
 *       404:
 *         description: No active subscription found or expired
 *         content:
 *           application/json:
 *             examples:
 *               noSlot:
 *                 value:
 *                   message: "No active plan found"
 *               noSubscription:
 *                 value:
 *                   message: "Subscription details not found"
 *               expired:
 *                 value:
 *                   message: "Subscription has expired"
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             example:
 *               message: "Server error"
 */
