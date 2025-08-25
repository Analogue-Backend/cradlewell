 // Baby
/**
 * @swagger
 * tags:
 *   name: User-Baby
 *   description: Baby profile management
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Baby:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *           example: "64f03cbfbcf86cd799439014"
 *         userId:
 *           type: string
 *           example: "64f03c9fbcf86cd799439001"
 *         name:
 *           type: string
 *           example: "Charan Yadav"
 *         dob:
 *           type: string
 *           format: date
 *           example: "2021-04-15"
 *         age:
 *           type: string
 *           example: "3"
 *         aadharNumber:
 *           type: string
 *           example: "123412341234"
 *         gender:
 *           type: string
 *           example: "Female"
 *         birthWeight:
 *           type: string
 *           example: "3.2"
 *         height:
 *           type: string
 *           example: "50"
 *         headCircumference:
 *           type: string
 *           example: "34"
 *         feeding:
 *           type: array
 *           items:
 *             type: string
 *           example: ["Breastfeeding", "Formula"]
 *         vaccine:
 *           type: string
 *           example: "BCG"
 *         healthStatus:
 *           type: array
 *           items:
 *             type: string
 *           example: ["Healthy"]
 *         hasMedicalHistory:
 *           type: boolean
 *           example: true
 *         medicalHistoryFiles:
 *           type: array
 *           items:
 *             type: string
 *             format: binary
 *         note:
 *           type: string
 *           example: "Baby has mild jaundice at birth"
 */

/**
 * @swagger
 * /user/add-baby:
 *   post:
 *     summary: Add a new baby to the user's profile
 *     tags: [User-Baby]
 *     security:
 *       - userAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - dob
 *               - gender
 *               - birthWeight
 *               - height
 *               - headCircumference
 *               - feeding
 *               - vaccine
 *               - healthStatus
 *               - hasMedicalHistory
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Charan Yadav"
 *               dob:
 *                 type: string
 *                 format: date
 *                 example: "2021-04-15"
 *               age:
 *                 type: string
 *                 example: "3"
 *               aadharNumber:
 *                 type: string
 *                 example: "123412341234"
 *               gender:
 *                 type: string
 *                 example: "Female"
 *               birthWeight:
 *                 type: string
 *                 example: "3.2"
 *               height:
 *                 type: string
 *                 example: "50"
 *               headCircumference:
 *                 type: string
 *                 example: "34"
 *               feeding:
 *                 type: string
 *                 description: Comma-separated values
 *                 example: "Breastfeeding,Formula"
 *               vaccine:
 *                 type: string
 *                 example: "BCG"
 *               healthStatus:
 *                 type: string
 *                 description: Comma-separated values
 *                 example: "Healthy"
 *               hasMedicalHistory:
 *                 type: boolean
 *                 example: true
 *               medicalHistoryFiles:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *               note:
 *                 type: string
 *                 example: "Baby has mild jaundice at birth"
 *     responses:
 *       200:
 *         description: Baby added successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Baby'
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /user/user-babies:
 *   get:
 *     summary: Get all babies linked to the logged-in user
 *     tags: [User-Baby]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: List of babies
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Baby'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /user/baby/{id}:
 *   get:
 *     summary: Get details of a specific baby by ID
 *     tags: [User-Baby]
 *     security:
 *       - userAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Baby ID
 *     responses:
 *       200:
 *         description: Baby details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Baby'
 *       404:
 *         description: Baby not found
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /user/baby/edit/{id}:
 *   put:
 *     summary: Update an existing baby's information
 *     tags: [User-Baby]
 *     security:
 *       - userAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Baby ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Updated Name"
 *               dob:
 *                 type: string
 *                 format: date
 *                 example: "2021-04-15"
 *               age:
 *                 type: string
 *                 example: "4"
 *               aadharNumber:
 *                 type: string
 *                 example: "567856785678"
 *               gender:
 *                 type: string
 *                 example: "Female"
 *               birthWeight:
 *                 type: string
 *                 example: "3.5"
 *               height:
 *                 type: string
 *                 example: "52"
 *               headCircumference:
 *                 type: string
 *                 example: "35"
 *               feeding:
 *                 type: string
 *                 example: "Formula"
 *               vaccine:
 *                 type: string
 *                 example: "DTP"
 *               healthStatus:
 *                 type: string
 *                 example: "Healthy"
 *               hasMedicalHistory:
 *                 type: boolean
 *                 example: false
 *               medicalHistoryFiles:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *               note:
 *                 type: string
 *                 example: "Updated health note"
 *     responses:
 *       200:
 *         description: Baby updated successfully
 *       404:
 *         description: Baby not found
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /user/health-tags:
 *   get:
 *     summary: Get all health tags
 *     tags: [User-Baby]
 *     security:
 *       - userAuth: []
 *     responses:
 *       200:
 *         description: Successfully fetched review tags
 *         content:
 *           application/json:
 *             examples:
 *               success:
 *                 summary: Tags found
 *                 value:
 *                   message: "Review tags fetched successfully"
 *                   data:
 *                     - _id: "66bf324f1a2cde0021a4f5a7"
 *                       name: "Politeness"
 *                       createdAt: "2025-08-10T10:22:15.123Z"
 *                       updatedAt: "2025-08-10T10:22:15.123Z"
 *                     - _id: "66bf324f1a2cde0021a4f5a8"
 *                       name: "Punctuality"
 *                       createdAt: "2025-08-10T10:25:11.987Z"
 *                       updatedAt: "2025-08-10T10:25:11.987Z"
 *               empty:
 *                 summary: No tags available
 *                 value:
 *                   success: true
 *                   message: "No review tags available"
 *                   data: []
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: "Internal server error"
 */

/**
 * @swagger
 * /user/baby/delete/{id}:
 *   delete:
 *     summary: Delete a baby by ID
 *     tags: [User-Baby]
 *     security:
 *       - userAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Baby ID to delete
 *     responses:
 *       200:
 *         description: Baby deleted successfully
 *       404:
 *         description: Baby not found
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */


