/**
 * @swagger
 * tags:
 *   name: User-Video-Consultation
 *   description: APIs for handling video consultations
 */

/**
 * @swagger
 * /user/enroll-videoconsultation:
 *   post:
 *     summary: Request a new video consultation
 *     tags: [User-Video-Consultation]
*     security:
 *       - userAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - subscriptionId
 *               - babyId
 *               - date
 *               - time
 *             properties:
 *               subscriptionId:
 *                 type: string
 *                 example: "64fcf91b3c9a2f0012d56a23"
 *               babyId:
 *                 type: string
 *                 example: "64fcf95c3c9a2f0012d56a30"
 *               date:
 *                 type: string
 *                 format: date
 *                 example: "2025-08-20"
 *               time:
 *                 type: string
 *                 example: "10:30 AM"
 *     responses:
 *       201:
 *         description: Video consultation requested successfully
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: Video consultation requested successfully
 *       400:
 *         description: Missing required fields
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /user/video-consultation-requests:
 *   get:
 *     summary: Get all video consultation requests for logged-in user
 *     tags: [User-Video-Consultation]
*     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: List of video consultations
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               consultations:
 *                 - doctorName: "Dr. Priya"
 *                   zoomLink: "https://zoom.us/j/1234567890"
 *                   date: "2025-08-18"
 *                   time: "11:00 AM"
 *       404:
 *         description: No consultations found for this user
 *       500:
 *         description: Server error
 */
