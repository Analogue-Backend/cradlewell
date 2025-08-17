const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp"); 
const NurseModel = require("../../../Models/NurseModel");
const UserModel = require("../../../Models/UserModel");
const validation = require("../../../middlewares/validation");
const { generateOtp } = require("../../../middlewares/handlers");
const { generateToken } = require("../../../middlewares/auth");
const nurseAuthController = require("../../../NurseApplication/Controllers/nurseAuthController")

jest.mock("../../../Models/NurseModel");
jest.mock("../../../Models/UserModel");
jest.mock("../../../middlewares/validation");
jest.mock("../../../middlewares/handlers");
jest.mock("../../../middlewares/auth");
const app = createTestApp();
app.post('/login',nurseAuthController.login)

describe("Nurse Login API", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if phone number is missing", async () => {
    const res = await request(app).post('/login').send({});
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Phone number is required");
  });

  test("should return 400 for invalid phone number", async () => {
    validation.isValidPhoneNumber.mockReturnValue("Invalid Phone number");
    const res = await request(app).post('/login').send({ phoneNumber: "123" });
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Invalid Phone number");
  });

  test("should return 400 if phone number already exists in user collection", async () => {
    validation.isValidPhoneNumber.mockReturnValue(null);
    UserModel.findOne.mockResolvedValue({ phoneNumber: "9999999999" });

    const res = await request(app).post('/login').send({ phoneNumber: "9999999999" });
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("This phone number is already registered as a user.");
  });

  test("should create new nurse if phone number not found", async () => {
    validation.isValidPhoneNumber.mockReturnValue(null);
    UserModel.findOne.mockResolvedValue(null);
    NurseModel.findOne.mockResolvedValue(null);

    generateOtp.mockReturnValue("4567");
    generateToken.mockReturnValue("mocked_token");

    const nurseSaveMock = jest.fn();
    NurseModel.mockImplementation((data) => ({
      ...data,
      save: nurseSaveMock,
    }));

    const res = await request(app).post('/login').send({ phoneNumber: "9998887776" });

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("OTP sent successfully");
    expect(res.body.token).toBe("mocked_token");
    expect(res.body.otp).toBe("4567");
    expect(nurseSaveMock).toHaveBeenCalled();
  });

  test("should return 1234 OTP for Swarna number", async () => {
    validation.isValidPhoneNumber.mockReturnValue(null);
    UserModel.findOne.mockResolvedValue(null);
    NurseModel.findOne.mockResolvedValue({
      _id: "mockedId",
      save: jest.fn(),
    });

    generateToken.mockReturnValue("swarnas_token");

    const res = await request(app).post('/login').send({ phoneNumber: "6303755548" });

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("OTP sent successfully");
    expect(res.body.otp).toBe("1234");
    expect(res.body.token).toBe("swarnas_token");
  });

  test("should return 500 on internal server error", async () => {
    validation.isValidPhoneNumber.mockReturnValue(null);
    UserModel.findOne.mockRejectedValue(new Error("DB crash"));

    const res = await request(app).post('/login').send({ phoneNumber: "9876543210" });

    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe("Internal Server Error");
  });
});
