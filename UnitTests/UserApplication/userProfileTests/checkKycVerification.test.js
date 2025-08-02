const request = require("supertest");
const {createTestApp} = require("../../setUpTestApp")
const userController = require("../../../UserApplication/Controllers/userController");
const User = require("../../../Models/UserModel");

const app = createTestApp();
app.use((req, res, next) => {
  req.userId = "64e0f15a6b34738c4c6a9d9a";
  next();
});

app.get("/user/kyc-status", userController.checkKycVerificationStatus);

jest.mock("../../../Models/UserModel");

describe("checkKycVerificationStatus", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 'User not found' if user does not exist", async () => {
    User.findById.mockResolvedValue(null);

    const res = await request(app).get("/user/kyc-status");

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe("User not found");
  });

  test("should return message if KYC is not verified", async () => {
    User.findById.mockResolvedValue({
      profile: { isKycVerified: false }
    });

    const res = await request(app).get("/user/kyc-status");

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Your KYC is not verified yet!");
  });

  test("should return message if KYC is verified", async () => {
    User.findById.mockResolvedValue({
      profile: { isKycVerified: true }
    });

    const res = await request(app).get("/user/kyc-status");

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Your KYC Is Verified");
  });

  test("should handle internal server error", async () => {
    User.findById.mockRejectedValue(new Error("DB error"));

    const res = await request(app).get("/user/kyc-status");

    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe("Error fetching profile");
  });
});
