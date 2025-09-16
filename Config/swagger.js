const express = require('express');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const dotenv = require("dotenv").config({path:'.env'});
const cors = require("cors");
const path = require("path");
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
      
        url: '/',
      },
    ],
    tags: [
      { name: 'User-Auth', description: 'User authentication related APIs' },
      { name: 'User-Profile', description: 'User profile management related APIs' },
      { name: 'User-Baby', description: 'User-Baby-related APIs' },
      {name :'User-Payment',description: 'User-Payment-relatedf APIs' },
      {name :'User-Slots',description: 'User Slots related APIs' },
      {name :'User-Checkin-Checkout',description: 'User Check-in Check-out related APIs' },
      {name :'User-Reviews',description: 'User Reviews related APIs' },
      {name :'User-Settings',description: 'User-Settings related APIs' },
      {name :'User-Video-Consultation',description: 'User-Video-Consultation related APIs' },
      {name :'User-Subscription',description: 'User-Subscription related APIs' },
      {name :'User-Slot-Change',description: 'User-Slot-Change-Request related APIs' },
      {name :'User-Notifications',description: 'User-Notifications related APIs' },
      {name :'User-Nurse-Visit',description: 'User-Nurse Visit related APIs' }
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
        url: '/',
      },
    ],
    tags: [
      { name: 'Nurse-Auth', description: 'Nurse login/OTP  related APIs' },
      { name: 'Nurse-Profile', description: 'Nurse profile related APIs' },
      { name:'Nurse-Slots',description:'Nurse Slots related APIs'},
      { name:'Nurse-Checkin-Checkout',description:'Nurse Checkin and Checkout related APIs'},
      { name:'Nurse-Leave-Request',description:'Nurse Leave Request related APIs'},
      { name:'Nurse-Review',description:'Nurse Reviews related APIs'},
      { name:'Nurse-Attendance',description:'Nurse Attendance related APIs'},
      { name:'Nurse-Settings',description:'Nurse Settings related APIs'},
      { name:'Nurse-Notifications',description:'Nurse Notifications related APIs'},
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
  '/user',
  swaggerUi.serveFiles(userSwaggerSpec),
  swaggerUi.setup(userSwaggerSpec, {
    swaggerOptions: {
      tagsSorter: (a, b) => {
        const order = ['User-Auth', 'User-Profile', 'User-Baby','User-Payment','User-Slots','User-Nurse-Visit','User-Checkin-Checkout','User-Reviews','User-Settings','User-Video-Consultation','User-Subscription','User-Slot-Change','User-Notification'];
        return order.indexOf(a) - order.indexOf(b);
      },
    },
  })
);

// Nurse Swagger docs
router.use(
  '/nurse',
  swaggerUi.serveFiles(nurseSwaggerSpec),
  swaggerUi.setup(nurseSwaggerSpec, {
    swaggerOptions: {
      tagsSorter: (a, b) => {
        const order = ['Nurse-Auth', 'Nurse-Profile','Nurse-Slots','Nurse-Checkin-Checkout','Nurse-Review','Nurse-Leave-Request','Nurse-Attendance','Nurse-Settings','Nurse-Notifications'];
        return order.indexOf(a) - order.indexOf(b);
      },
    },
  })
);

module.exports = router;
