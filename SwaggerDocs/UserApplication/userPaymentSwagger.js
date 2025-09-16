// User Payment
/**
 * @swagger
 * tags:
 *   name: User-Payment
 *   description: Manage care package subscriptions and payments
 */

/**
 * @swagger
 * /user/subscribe-to-package:
 *   post:
 *     summary: Subscribe to a care package
 *     tags: [User-Payment]
 *     security:
 *       - userAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - carePackageId
 *               - selectedTimeSlot
 *               - startDate
 *               - babyId
 *             properties:
 *               carePackageId:
 *                 type: string
 *                 description: ID of the care package
 *               selectedTimeSlot:
 *                 type: string
 *                 description: Selected time slot (e.g., "09:00-12:00")
 *               startDate:
 *                 type: string
 *                 format: date
 *                 description: Subscription start date
 *               babyId:
 *                 type: string
 *                 description: ID of the baby
 *               isTrial:
 *                 type: boolean
 *                 description: Whether the subscription is a trial
 *               duration:
 *                 type: integer
 *                 enum: [15, 30]
 *                 description: Duration in days (required if not trial)
 *           example:
 *             carePackageId: "64b9cde1297a7a2f04a1d23b"
 *             selectedTimeSlot: "09:00 A.M.-12:00 A.M."
 *             startDate: "2025-08-12"
 *             babyId: "64b9cdf3297a7a2f04a1d23d"
 *             isTrial: false
 *             duration: 30
 *     responses:
 *       200:
 *         description: |
 *           It can be any one of these responses:
 *           - Subscription created successfully
 *           - Payment required
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Missing required fields
 *           - Invalid duration (must be 15 or 30 days)
 *           - Trial already used
 *           - Amount exceeds Razorpay limit of ₹5,00,000
 *       403:
 *         description: |
 *           It can be any one of these responses:
 *           - KYC verification is required to subscribe
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - User not found
 *           - Care Package not found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Subscription failed
 */

/**
 * @swagger
 * /user/verify-payment:
 *   post:
 *     summary: Verify Razorpay payment for subscription
 *     tags: [User-Payment]
 *     security:
 *       - userAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - razorpay_order_id
 *               - razorpay_payment_id
 *               - razorpay_signature
 *               - carePackageId
 *             properties:
 *               razorpay_order_id:
 *                 type: string
 *               razorpay_payment_id:
 *                 type: string
 *               razorpay_signature:
 *                 type: string
 *               carePackageId:
 *                 type: string
 *           example:
 *             razorpay_order_id: "order_My8xQ7wKljqPpN"
 *             razorpay_payment_id: "pay_My8zJkL8wKQjvT"
 *             razorpay_signature: "b1946ac92492d2347c6235b4d2611184"
 *             carePackageId: "64ba0ee5297a7a2f04a1d24a"
 *     responses:
 *       200:
 *         description: Payment verified and subscription activated
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Invalid signature
 *           - Payment already verified
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Package not found
 *           - Aleady Subsciped written by swarna
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Payment verification failed
 */

/**
 * @swagger
 * /user/user-subscription-status:
 *   get:
 *     summary: Get the user's active subscription status
 *     tags: [User-Payment]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: List of active subscriptions
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - No active subscriptions found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Failed to fetch subscription status
 */

/**
 * @swagger
 * /user/paused-dates/{subscriptionId}:
 *   get:
 *     summary: Get the user's Paused Dates
 *     tags: [User-Payment]
 *     security:
 *       - userAuth: []
 *     parameters:
 *       - in: path
 *         name: subscriptionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Provide Subscription ID.
 *         example: "64ba0ee5297a7a2f04a1d24a"
 *     responses:
 *       200:
 *         description: List of paused dates
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Subscription not found
 *           - Subscription ID is required
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Failed to fetch paused days
 */
