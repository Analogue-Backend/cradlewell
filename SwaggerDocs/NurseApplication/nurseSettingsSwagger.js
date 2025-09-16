/**
 * @swagger
 * tags:
 *   name: Nurse-Settings
 *   description: APIs related to nurse settings
 */

/**
 * @swagger
 * /nurse/get-settings:
 *   get:
 *     summary: Get Need Help / Support settings
 *     tags: [Nurse-Settings]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Support settings fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 emailSupport:
 *                   type: string
 *                   example: support@analogue.com
 *                 contactSupport:
 *                   type: string
 *                   example: +91-9876543210
 *                 emergencyHotline:
 *                   type: string
 *                   example: 108
 *       404:
 *         description: Settings not found
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /nurse/get-sos-number:
 *   get:
 *     summary: Get SOS settings
 *     tags: [Nurse-Settings]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: SOS number fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 emergencyHotline:
 *                   type: string
 *                   example: 9347491679
 *       404:
 *         description: Settings not found
 *       500:
 *         description: Server error
 */


/**
 * @swagger
 * /nurse/get-policies:
 *   get:
 *     summary: Get List of Policies 
 *     tags: [Nurse-Settings]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Fetches List of Terms and Conditions and Privacy Policies
 *       404:
 *         description: Settings not found
 *       500:
 *         description: Server error
 */


