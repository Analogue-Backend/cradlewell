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
 *         birthWeightUnit:
 *           type: string
 *           example: "kg"
 *         height:
 *           type: string
 *           example: "50"
 *         heightUnit:
 *           type: string
 *           example: "cm"
 *         headCircumference:
 *           type: string
 *           example: "34"
 *         headCircumferenceUnit:
 *           type: string
 *           example: "cm"
 *         feeding:
 *           type: string
 *           enum: [Breastfeeding, Formula, Mixed]
 *           example: "Breastfeeding"
 *         vaccine:
 *           type: string
 *           example: "BCG"
 *         healthStatus:
 *           type: array
 *           items:
 *             type: string
 *           example: ["Healthy", "Healthy"]
 *           style: form
 *           explode: true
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
 *               - birthWeightUnit
 *               - height
 *               - heightUnit
 *               - headCircumference
 *               - headCircumferenceUnit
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
 *               birthWeightUnit:
 *                 type: string
 *                 example: "kg"
 *               height:
 *                 type: string
 *                 example: "50"
 *               heightUnit:
 *                 type: string
 *                 example: "cm"
 *               headCircumference:
 *                 type: string
 *                 example: "34"
 *               headCircumferenceUnit:
 *                 type: string
 *                 example: "cm"
 *               feeding:
 *                 type: string
 *                 enum: [Breastfeeding, Formula, Mixed]
 *                 example: "Breastfeeding"
 *               vaccine:
 *                 type: string
 *                 example: "BCG"
 *               healthStatus:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["Healthy"]
 *                 style: form
 *                 explode: true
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
 *       400:
 *         description: |
 *           It can be any one of these responses:
 *           - Validation error
 *           - Medical history files are required
 *           - Invalid file format or size
 *       401:
 *         description: |
 *           It can be any one of these responses:
 *           - Unauthorized
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - User not found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Failed to add baby
 *           - Server error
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
 *         description: Babies fetched successfully
 *       401:
 *         description: |
 *           It can be any one of these responses:
 *           - Unauthorized
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - No baby found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Failed to fetch babies
 *           - Server error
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
 *         description: Baby details fetched successfully
 *       401:
 *         description: |
 *           It can be any one of these responses:
 *           - Unauthorized
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Baby not found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Failed to fetch baby
 *           - Server error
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
 *               birthWeightUnit:
 *                 type: string
 *                 example: "kg"
 *               height:
 *                 type: string
 *                 example: "52"
 *               heightUnit:
 *                 type: string
 *                 example: "cm"
 *               headCircumference:
 *                 type: string
 *                 example: "35"
 *               headCircumferenceUnit:
 *                 type: string
 *                 example: "cm"
 *               feeding:
 *                 type: string
 *                 enum: [Breastfeeding, Formula, Mixed]
 *                 example: "Formula"
 *               vaccine:
 *                 type: string
 *                 example: "DTP"
 *               healthStatus:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["Healthy", "Allergic to milk"]
 *                 style: form
 *                 explode: true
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
 *       401:
 *         description: |
 *           It can be any one of these responses:
 *           - Unauthorized
 *       403:
 *         description: |
 *           It can be any one of these responses:
 *           - Unauthorized or Baby not found
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Baby not found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Failed to update baby
 *           - Server error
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
 *         description: |
 *           It can be any one of these responses:
 *           - Review tags fetched successfully
 *           - No review tags available
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Internal server error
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
 *       401:
 *         description: |
 *           It can be any one of these responses:
 *           - Unauthorized
 *       404:
 *         description: |
 *           It can be any one of these responses:
 *           - Baby not found
 *       500:
 *         description: |
 *           It can be any one of these responses:
 *           - Failed to delete baby
 *           - Server error
 */
