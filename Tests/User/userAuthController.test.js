const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const supertest = require("supertest");
const express = require("express");
const jwt = require("jsonwebtoken");

const userAuthController = require("../../UserApplication/Controllers/userAuthController");
const User = require("../../Models/UserModel");

const app = express();
app.use(express.json());

// Mock middleware to inject req.userId from token
app.use((req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (token) {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
  }
  next();
});

app.post("/login", userAuthController.login);
app.post("/verify-otp", userAuthController.otpVerification);
app.post("/resend-otp", userAuthController.resendOtp);
app.post("/logout", userAuthController.logout);

describe("User Auth Controller", () => {
  let mongoServer;
  let token;
  let user;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  it("should login and create a new user with OTP", async () => {
    const res = await supertest(app)
      .post("/login")
      .send({ phoneNumber: "6303755548" });

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty("otp");
    expect(res.body).toHaveProperty("token");

    token = res.body.token;
    user = await User.findOne({ phoneNumber: "9999999999" });
  });

  it("should verify OTP correctly", async () => {
    const res = await supertest(app)
      .post("/verify-otp")
      .set("Authorization", `Bearer ${token}`)
      .send({ otp: user.otp });

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("OTP verified successfully");

    const updatedUser = await User.findById(user._id);
    expect(updatedUser.isVerified).toBe(true);
  });

  it("should resend OTP", async () => {
    const res = await supertest(app)
      .post("/resend-otp")
      .set("Authorization", `Bearer ${token}`)
      .send();

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("OTP resent successfully");

    const refreshedUser = await User.findById(user._id);
    expect(refreshedUser.otp).not.toBeNull();
  });

  it("should logout user", async () => {
    const res = await supertest(app)
      .post("/logout")
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("User logged out successfully");

    const loggedOutUser = await User.findById(user._id);
    expect(loggedOutUser.isVerified).toBe(false);
    expect(loggedOutUser.otp).toBe(null);
  });
});
