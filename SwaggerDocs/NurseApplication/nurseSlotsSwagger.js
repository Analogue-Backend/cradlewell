/**
 * @swagger
 * tags:
 *   name: Nurse-Slots
 *   description: Nurse profile, slot, and document management
 */
/**
 * @swagger
 * /nurse/get-today-slots:
 *   get:
 *     summary: Get today’s assigned slots for nurse
 *     tags: [Nurse-Slots]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Today’s slots retrieved
 *       500:
 *         description: Internal server error while fetching today’s slots
 */

/**
 * @swagger
 * /nurse/get-tommorow-slots:
 *   get:
 *     summary: Get tomorrow’s assigned slots for nurse
 *     tags: [Nurse-Slots]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Tomorrow’s slots retrieved
 *       500:
 *         description: Internal server error while fetching tomorrow’s slots
 */

/**
 * @swagger
 * /nurse/get-upcomming-slots:
 *   get:
 *     summary: Get upcoming slots for nurse
 *     tags: [Nurse-Slots]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Upcoming slots retrieved
 *       500:
 *         description: Internal server error while fetching tomorrow’s slots
 */

/**
 * @swagger
 * /nurse/get-past-slots:
 *   get:
 *     summary: Get past slots for nurse
 *     tags: [Nurse-Slots]
 *     security:
 *       - nurseAuth: []
 *     responses:
 *       200:
 *         description: Past slots retrieved
 *       500:
 *         description: Internal server error while fetching tomorrow’s slots
 */