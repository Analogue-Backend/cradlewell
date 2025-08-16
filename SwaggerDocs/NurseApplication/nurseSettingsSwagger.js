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
 *               emailSupport: "support@healthcare.com"
 *               contactSupport: "+91-9876543210"
 *               emergencyHotline: "108"
 *       404:
 *         description: Settings not found
 *       500:
 *         description: Internal server error while fetching settings
 */
