const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const userAuthController = require("../../../UserApplication/Controllers/userAuthController");
const User = require("../../../Models/UserModel");


const app = createTestApp();
app.use((req, res, next) => {
  if (req.headers["x-user-id"]) {
    req.userId = req.headers["x-user-id"];
  }
  next();
});

app.post("/logout", userAuthController.logout);
jest.mock("../../../Models/UserModel");
jest.mock("../../../middlewares/validation");
jest.mock("jsonwebtoken");
const mockUserId = "64a5b7695fcd9b00125d64d8"; 

describe("POST /logout", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });
  test("should return 400 if user is not logged in", async () => {
    const res = await request(app).post("/logout");
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("User not logged in");
  });
  test("should return 404 if user not found", async () => {
    User.findById.mockResolvedValue(null);

    const res = await request(app).post("/logout").set("x-user-id", mockUserId);

    expect(User.findById).toHaveBeenCalledWith(mockUserId);
    expect(res.status).toBe(404);
    expect(res.body.message).toBe("User not found");
  });
  test("Should clear user tokens,otp,fcmtokens and cookie and return 200 saying user logged out successfully", async () => {
    const saveMock = jest.fn().mockResolvedValue();

    const mockUser = {
      authtoken: null,
      otp: null,
      fcmToken: null,
      fcmTokenType: null,
      save: saveMock,
    };
    User.findById.mockResolvedValue(mockUser);

    const res = await request(app).post("/logout").set("x-user-id", mockUserId);

    expect(saveMock).toHaveBeenCalled();

    const cookies = res.headers["set-cookie"] || [];
    const cleared = cookies.some((c) => c.startsWith("token=;"));
    expect(cleared).toBe(true);

    expect(mockUser.authtoken).toBeNull();
    expect(mockUser.otp).toBeNull();
    expect(mockUser.fcmToken).toBeNull();
    expect(mockUser.fcmTokenType).toBeNull();

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("User logged out successfully");
  });
  test("should return 500 Internal Server Error if something goes wrong", async () => {
    User.findById.mockRejectedValue(new Error("DB failure"));

    const res = await request(app).post("/logout").set("x-user-id", mockUserId);

    expect(User.findById).toHaveBeenCalledWith(mockUserId);
    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Internal Server Error");
  });
});
