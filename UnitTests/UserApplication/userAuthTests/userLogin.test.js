const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const userAuthController = require("../../../UserApplication/Controllers/userAuthController");
const User = require("../../../Models/UserModel");
const validation = require("../../../middlewares/validation");
const jwt = require("jsonwebtoken");

const app = createTestApp();
app.post("/login", userAuthController.login);

jest.mock("../../../Models/UserModel");
jest.mock("../../../middlewares/validation");
jest.mock("jsonwebtoken");

describe("POST /login", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if phone number is missing", async () => {
    const res = await request(app).post("/login").send({});
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Phone Number is required");
  });

  test("should return 400 if phone number is invalid", async () => {
    validation.isValidPhoneNumber.mockReturnValue("Invalid phone number");

    const res = await request(app)
      .post("/login")
      .send({ phoneNumber: "123" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid phone number");
  });

  test("should create new user if not found, generate OTP and token", async () => {
    const phoneNumber = "9876543210";

    validation.isValidPhoneNumber.mockReturnValue(null); // valid number
    User.findOne.mockResolvedValue(null); // user not found
    jwt.sign.mockReturnValue("mock-token");

    const saveMock = jest.fn().mockResolvedValue();
    User.mockImplementation(() => ({
      save: saveMock,
      _id: "64a5b7695fcd9b00125d64d8",
    }));

    const res = await request(app).post("/login").send({ phoneNumber });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("OTP sent successfully");
    expect(res.body).toHaveProperty("otp");
    expect(res.body).toHaveProperty("token");
    expect(saveMock).toHaveBeenCalled();
  });

  test("should return hardcoded OTP 1234 for number 6303755548", async () => {
    const phoneNumber = "6303755548";

    validation.isValidPhoneNumber.mockReturnValue(null);
    User.findOne.mockResolvedValue(null);
    jwt.sign.mockReturnValue("test-token");

    const saveMock = jest.fn().mockResolvedValue();
    User.mockImplementation(() => ({
      save: saveMock,
      _id: "64a5b7695fcd9b00125d64d8",
    }));

    const res = await request(app).post("/login").send({ phoneNumber });

    expect(res.status).toBe(200);
    expect(res.body.otp).toBe("1234");
    expect(res.body.token).toBe("test-token");
  });

  test("should handle internal server error", async () => {
    const phoneNumber = "9999999999";

    validation.isValidPhoneNumber.mockReturnValue(null);
    User.findOne.mockRejectedValue(new Error("Database failure"));

    const res = await request(app).post("/login").send({ phoneNumber });

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Internal Server Error");
    expect(res.body).toHaveProperty("error");
  });
});
