/**
 * @swagger
 * tags:
 *   name: User-Nurse-Visit
 *   description: Endpoints for User Nurse Visit related APIs
 */
/**
 * @swagger
 * /user/update-nurse-visit:
 *   post:
 *     summary: Update Nurse Visit from User Side
 *     tags: [User-Nurse-Visit]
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
 *               - startDate
 *               - selectedTimeSlot
 *             properties:
 *               subscriptionId:
 *                 type: string
 *                 example: "64fcf91b3c9a2f0012d56a23"
 *               startDate:
 *                 type: Date
 *                 example: "2025-08-20"
 *               selectedTimeSlot:
 *                 type: string
 *                 example: "10:30 A.M - 11:00 A.M."
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Nurse visit updated successfully.
 *       403:
 *         description: |
 *           It can be any one of these responses:
 *           - You have already updated your nursevisit once.
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Start date and time slot are required.
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Subscription not found.
 *           - Your nurse already assigned
 * 
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Internal Server error
 */