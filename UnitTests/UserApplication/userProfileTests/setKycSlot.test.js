const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const userController = require("../../../UserApplication/Controllers/userController");
const User = require("../../../Models/UserModel");

jest.mock("../../../Models/UserModel");

const app = createTestApp();
const mockUserId = "64e0f15a6b34738c4c6a9d9a";

// Middleware to inject mock userId
app.post("/set-kyc-slot", (req, res, next) => {
  req.userId = mockUserId;
  next();
}, userController.setKycSlot);

describe("POST /set-kyc-slot", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if date or slot is missing", async () => {
    const res = await request(app)
      .post("/set-kyc-slot")
      .send({}); // missing fields

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Date and slot required");
  });

  test("should return 404 if user not found", async () => {
    User.findById.mockResolvedValue(null);

    const res = await request(app)
      .post("/set-kyc-slot")
      .send({
        kycVerificationDate: "2025-08-01",
        kycTimeSlot: "10:00 AM",
      });

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe("User not found");
  });

  test("should return 400 if KYC is already verified", async () => {
    User.findById.mockResolvedValue({
      profile: { isKycVerified: true }
    });

    const res = await request(app)
      .post("/set-kyc-slot")
      .send({
        kycVerificationDate: "2025-08-01",
        kycTimeSlot: "10:00 AM",
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("KYC is already verified");
  });

  test("should update KYC slot and return success message", async () => {
    const saveMock = jest.fn().mockResolvedValue();
    const mockUser = {
      profile: {
        isKycVerified: false,
        kycVerificationDate: null,
        kycTimeSlot: null,
      },
      save: saveMock,
    };

    User.findById.mockResolvedValue(mockUser);

    const res = await request(app)
      .post("/set-kyc-slot")
      .send({
        kycVerificationDate: "2025-08-01",
        kycTimeSlot: "10:00 AM",
      });

    expect(mockUser.profile.kycVerificationDate.toISOString()).toBe("2025-08-01T00:00:00.000Z");
    expect(mockUser.profile.kycTimeSlot).toBe("10:00 AM");
    expect(saveMock).toHaveBeenCalled();
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Your KYC Under Verification ");
  });

  test("should return 500 on internal server error", async () => {
    User.findById.mockRejectedValue(new Error("DB error"));

    const res = await request(app)
      .post("/set-kyc-slot")
      .send({
        kycVerificationDate: "2025-08-01",
        kycTimeSlot: "10:00 AM",
      });

    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe("Server error");
  });
});
