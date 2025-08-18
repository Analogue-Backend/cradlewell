
/**
 * @swagger
 * tags:
 *   name: Nurse-Attendance
 *   description: APIs related to nurse attendance
 */
/**
 * @swagger
 * /nurse/attendance:
 *   get:
 *     summary: Get nurse's past attendance details
 *     tags: [Nurse-Attendance]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Attendance records fetched successfully
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               previousSlots:
 *                 - userName: "John Doe"
 *                   packageName: "Premium Package"
 *                   timeSlot: "10:00 AM - 12:00 PM"
 *                   date: "2025-08-10T00:00:00.000Z"
 *                   dateId: "64c3f9df3f8e3b5c1a123456"
 *                   checkInTime: "10:05 AM"
 *                   checkOutTime: "11:55 AM"
 *                   isCheckInCompleted: true
 *                   isCheckoutCompleted: true
 *                   isEarlyCheckIn: false
 *                   isLateCheckIn: true
 *                   isEarlyCheckOut: false
 *                   isLateCheckOut: false
 *                   timeServed: "1h 50min"
 *               count: 1
 *       401:
 *         description: Unauthorized - nurse not authenticated
 *       500:
 *         description: Internal server error while fetching attendance
 */

/**
 * @swagger
 * /nurse/get-nurse-tomorrow-reminders:
 *   get:
 *     summary: Get nurse's reminders for tomorrow
 *     tags: [Nurse-Attendance]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Reminders fetched successfully
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               reminders:
 *                 - message: "John Doe Appointment tomorrow at 10:00 AM - 12:00 PM"
 *                 - message: "Jane Smith Appointment tomorrow at 2:00 PM - 4:00 PM"
 *               count: 2
 *       401:
 *         description: Unauthorized - nurse not authenticated
 *       500:
 *         description: Internal server error while fetching reminders
 *         
 */
