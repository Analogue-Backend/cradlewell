const express = require("express");
const session = require("express-session");
const fileUpload = require('express-fileupload');



process.env.JWT_SECRET_KEY = "test_secret";

const createTestApp = () => {
  const app = express();
  app.use(fileUpload());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(
    session({
      secret: "test",
      resave: false,
      saveUninitialized: true,
    })
  );
  return app;
};

module.exports = {
  createTestApp,
};
