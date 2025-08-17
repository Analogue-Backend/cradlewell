const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
// const { generateOtp } = require("../../../middlewares/handlers");
// const { generateToken } = require("../../../middlewares/auth");
const nurseAuthController = require("../../../NurseApplication/Controllers/nurseAuthController");
const NurseModel = require("../../../Models/NurseModel");

jest.mock("../../../Models/NurseModel");

const app = createTestApp();
app.post('/otp-verification', nurseAuthController.otpVerification);
describe("Nurse OTP Verification API", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if OTP is not provided", async () => {
    const res = await request(app)
      .post("/otp-verification")
      .set("nurse-id", "mockedNurseId") 
      .send({});

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("OTP is required");
  });

  test("should return 404 if nurse not found", async () => {
    NurseModel.findById.mockResolvedValue(null);

    const res = await request(app)
      .post("/otp-verification")
      .set("nurse-id", "mockedNurseId")
      .send({ otp: "1234" });

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe("Nurse not found");
  });

  test("should return 400 if OTP is invalid", async () => {
    NurseModel.findById.mockResolvedValue({ otp: "5678" });

    const res = await request(app)
      .post("/otp-verification")
      .set("nurse-id", "mockedNurseId")
      .send({ otp: "1234" });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Invalid OTP");
  });

  test("should verify OTP and update nurse", async () => {
    const saveMock = jest.fn();
    NurseModel.findById.mockResolvedValue({ otp: "1234", save: saveMock });

    const res = await request(app)
      .post("/otp-verification")
      .set("nurse-id", "mockedNurseId")
      .send({ otp: "1234" });

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("OTP verified successfully");
    expect(saveMock).toHaveBeenCalled();
  });
});
