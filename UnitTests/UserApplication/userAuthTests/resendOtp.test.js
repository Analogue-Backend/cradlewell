const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp"); 
const userAuthController = require("../../../UserApplication/Controllers/userAuthController");
const User = require("../../../Models/UserModel");
const { generateOtp } = require("../../../middlewares/handlers");

jest.mock("../../../Models/UserModel");
jest.mock("../../../middlewares/handlers");

const app = createTestApp();

// Mock middleware to inject userId
app.post("/resend-otp", (req, res, next) => {
  req.userId = "64a5b7695fcd9b00125d64d8";
  next();
}, userAuthController.resendOtp);

describe("resendOtp", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return 401 if userId is missing", async () => {
    const noUserApp = createTestApp();

    noUserApp.post("/resend-otp", userAuthController.resendOtp);

    const res = await request(noUserApp).post("/resend-otp");
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Token is required");
  });

  it("should return 404 if user not found", async () => {
    User.findById.mockResolvedValue(null);

    const res = await request(app).post("/resend-otp");

    expect(User.findById).toHaveBeenCalledWith("64a5b7695fcd9b00125d64d8");
    expect(res.status).toBe(404);
    expect(res.body.message).toBe("User not found");
  });

  it("should resend OTP successfully", async () => {
    const fakeUser = {
      phoneNumber: "9999999999",
      save: jest.fn(),
    };

    User.findById.mockResolvedValue(fakeUser);
    generateOtp.mockReturnValue("9876");

    const res = await request(app).post("/resend-otp");

    expect(User.findById).toHaveBeenCalledWith("64a5b7695fcd9b00125d64d8");
    expect(fakeUser.otp).toBe("9876");
    expect(fakeUser.save).toHaveBeenCalled();
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("OTP resent successfully");
    expect(res.body.otp).toBe("9876");
  });

  it("should return 500 on server error", async () => {
    User.findById.mockRejectedValue(new Error("DB error"));

    const res = await request(app).post("/resend-otp");

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Internal Server Error");
    expect(res.body.error).toBe("DB error");
  });
});
