const express = require('express');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const path = require('path');

const router = express.Router();

//  options - USER 
const userSwaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'CareCradle API - User',
      description: 'API documentation for User operations',
      version: '1.0.0',
    },
    servers: [
      {
        url: 'http://localhost:8002',
      },
    ],
    tags: [
      { name: 'User-Auth', description: 'User authentication APIs' },
      { name: 'User-Profile', description: 'User profile management APIs' },
      { name: 'User-Baby', description: 'Baby-related APIs' },
      {name :'Payment',description: 'Payment-relatedf APIs' },
      {name :'User-Checkout-Slots-Reviews',description: 'User-Checkout&Slots&Reviews related APIs' }
    ],
    components: {
      securitySchemes: {
        userAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT authentication token for Users',
        },
      },
    },
  },
  apis: [path.join(__dirname, '../SwaggerDocs/UserApplication/*.js')],
};

// options- NURSE 
const nurseSwaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'CareCradle API - Nurse',
      description: 'API documentation for Nurse operations',
      version: '1.0.0',
    },
    servers: [
      {
        url: 'http://localhost:8002',
      },
    ],
    tags: [
      { name: 'Nurse-Auth', description: 'Nurse login/OTP APIs' },
      { name: 'Nurse-Profile', description: 'Nurse profile and slot management APIs' },
      { name:'Nurse-Checkout',description:'Nurse-Checkout,Sick and Leave related APIs'}
    ],
    components: {
      securitySchemes: {
        nurseAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT authentication token for Nurses',
        },
      },
    },
  },
  apis: [path.join(__dirname, '../SwaggerDocs/NurseApplication/*.js')],
};


const userSwaggerSpec = swaggerJsdoc(userSwaggerOptions);
const nurseSwaggerSpec = swaggerJsdoc(nurseSwaggerOptions);

//User Swagger docs
router.use(
  '/swagger-api-docs/user',
  swaggerUi.serveFiles(userSwaggerSpec),
  swaggerUi.setup(userSwaggerSpec, {
    swaggerOptions: {
      tagsSorter: (a, b) => {
        const order = ['User-Auth', 'User-Profile', 'User-Baby','Payment','User-Checkout-Slots-Reviews'];
        return order.indexOf(a) - order.indexOf(b);
      },
    },
  })
);

// Nurse Swagger docs
router.use(
  '/swagger-api-docs/nurse',
  swaggerUi.serveFiles(nurseSwaggerSpec),
  swaggerUi.setup(nurseSwaggerSpec, {
    swaggerOptions: {
      tagsSorter: (a, b) => {
        const order = ['Nurse-Auth', 'Nurse-Profile', 'Nurse-Checkout'];
        return order.indexOf(a) - order.indexOf(b);
      },
    },
  })
);

module.exports = router;
