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
 *         description: |
 *           It can be any one of these responses:
 *           - Video consultation requested successfully
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - All fields are required
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Server error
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
 *         description: |
 *           It can be any one of these responses:
 *           - List of approved video consultations
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - No consultations found for this user
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Server error
 */

/**
 * @swagger
 * /user/video-consultation-slots:
 *   get:
 *     summary: Get all video consultation slots for logged-in user
 *     tags: [User-Video-Consultation]
 *     security:
 *       - userAuth: []
 *     parameters:
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *         description: Optional. Filter slots for a specific date (YYYY-MM-DD).
 *         example: "2025-08-29"
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - List of video consultation slots
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - No consultations slots found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Failed to fetch consultation slots
 */