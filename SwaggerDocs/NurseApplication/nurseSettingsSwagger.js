/**
 * @swagger
 * tags:
 *   name: Nurse-Settings
 *   description: APIs related to nurse settings.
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
 *             example:
 *               emailSupport: "support@analogue.com"
 *               contactSupport: "+91-9876543210"
 *               emergencyHotline: "108"
 *       404:
 *         description: Settings not found
 *       500:
 *         description: Internal server error while fetching settings
 */
/** 
 * @swagger
 * /nurse/get-sos-number:
 *   get:
 *     summary: Get SoS settings
 *     tags: [Nurse-Settings]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: No Response Message Property
 *         content:
 *           application/json:
 *             example:
 *               emergencyHotline: "9347491679"
 *       404:
 *         description: Settings not found
 *       500:
 *         description: Server Error
 */