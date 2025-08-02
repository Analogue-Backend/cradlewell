const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const userAuthController = require("../../../UserApplication/Controllers/userAuthController");
const User = require("../../../Models/UserModel");
const mongoose = require("mongoose");

// Create test app
const app = createTestApp();

// Custom middleware to mock userId from token
app.use((req, res, next) => {
  req.userId = new mongoose.Types.ObjectId().toString(); // mock valid ObjectId
  next();
});

// Register the test route
app.post("/verify-otp", userAuthController.otpVerification);

// Mock User model
jest.mock("../../../Models/UserModel");

describe("POST /verify-otp", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if OTP is missing", async () => {
    const res = await request(app).post("/verify-otp").send({});
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("OTP is required");
  });

  test("should return 404 if user not found", async () => {
    User.findById.mockResolvedValue(null);

    const res = await request(app).post("/verify-otp").send({ otp: "1234" });
    expect(res.status).toBe(404);
    expect(res.body.message).toBe("User not found");
  });

  test("should return 400 if OTP does not match", async () => {
    const mockUser = {
      otp: "9999",
    };
    User.findById.mockResolvedValue(mockUser);

    const res = await request(app).post("/verify-otp").send({ otp: "1234" });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Please Enter valid OTP");
  });

  test("should verify user if OTP matches", async () => {
    const saveMock = jest.fn().mockResolvedValue();
    const mockUser = {
      otp: "1234",
      isVerified: false,
      save: saveMock,
    };

    User.findById.mockResolvedValue(mockUser);

    const res = await request(app).post("/verify-otp").send({ otp: "1234" });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("OTP verified successfully");
    expect(mockUser.isVerified).toBe(true);
    expect(saveMock).toHaveBeenCalled();
  });

  test("should return 500 on internal error", async () => {
    User.findById.mockRejectedValue(new Error("DB Failure"));

    const res = await request(app).post("/verify-otp").send({ otp: "1234" });

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Internal Server Error");
    expect(res.body).toHaveProperty("error");
  });
});
