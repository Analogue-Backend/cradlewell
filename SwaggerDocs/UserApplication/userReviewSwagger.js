/** 
 * @swagger
 * tags:
 *   name: User-Reviews
 *   description: Manage nurse slots, bookings, OTPs, and reviews
 */

/**
 * @swagger
 * /user/add-review/{dateId}:
 *   post:
 *     summary: Submit a review for a nurse booking
 *     tags: [User-Reviews]
 *     security:
 *       - userAuth: []
 *     parameters:
 *       - in: path
 *         name: dateId
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the booking date to review
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - rating
 *               - reviewText
 *             properties:
 *               rating:
 *                 type: number
 *                 description: Rating out of 5
 *                 example: 4.5
 *               reviewText:
 *                 type: string
 *                 description: Text review for the booking
 *                 example: "The nurse was professional and punctual."
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Review submitted successfully
 *           - Review updated successfully
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Rating and reviewText are required
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Date not found in any slot assignment
 *           - Date entry not found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Internal server error while submitting review
 */

/**
 * @swagger
 * /user/get-nurse-ratings:
 *   get:
 *     summary: Get Nurse Ratings
 *     tags: [User-Reviews]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Nurse Reviews Fetched Succesfully
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - User Id is Required
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Internal server error 
 */