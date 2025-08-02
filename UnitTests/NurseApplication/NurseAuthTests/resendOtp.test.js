const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const nurseAuthController = require("../../../NurseApplication/Controllers/nurseAuthController");
const NurseModel = require("../../../Models/NurseModel");

jest.mock("../../../Models/NurseModel");

const app = createTestApp();
app.post('/resend-otp', nurseAuthController.resendOtp);

describe("Nurse Resend OTP API", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 404 if nurse not found", async () => {
    NurseModel.findById.mockResolvedValue(null);

    const res = await request(app)
      .post("/resend-otp")
      .set("nurse-id", "mockedNurseId");

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe("Nurse not found");
  });

  test("should resend OTP and return it in response", async () => {
    const saveMock = jest.fn();
    const mockedNurse = {
      phoneNumber: "9876543210",
      save: saveMock,
    };

    NurseModel.findById.mockResolvedValue(mockedNurse);

    const res = await request(app)
      .post("/resend-otp")
      .set("nurse-id", "mockedNurseId");

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("OTP resent successfully");
    expect(res.body.otp).toBeDefined();
    expect(saveMock).toHaveBeenCalled();
  });

  test("should resend fixed OTP for test number 6303755548", async () => {
    const saveMock = jest.fn();
    const mockedNurse = {
      phoneNumber: "6303755548",
      save: saveMock,
    };

    NurseModel.findById.mockResolvedValue(mockedNurse);

    const res = await request(app)
      .post("/resend-otp")
      .set("nurse-id", "mockedNurseId");

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("OTP resent successfully");
    expect(res.body.otp).toBe("1234");
    expect(saveMock).toHaveBeenCalled();
  });
});
