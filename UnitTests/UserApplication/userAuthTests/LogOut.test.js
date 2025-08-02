const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp"); 
const User = require("../../../Models/UserModel"); 
const userAuthController = require("../../../UserApplication/Controllers/userAuthController"); // adjust path
jest.mock("../../../Models/UserModel");

const app = createTestApp();
app.post("/logout", async (req, res) => {
 
  req.userId = req.body.userId; 
  await userAuthController.logout(req, res);
});

describe("POST /logout", () => {
  it("should return 400 if userId is missing", async () => {
    const res = await request(app).post("/logout").send({});
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("User not logged in");
  });

  it("should return 404 if user is not found", async () => {
    User.findById.mockResolvedValue(null);

    const res = await request(app).post("/logout").send({ userId: "64a5b7695fcd9b00125d64d8" });
    expect(res.status).toBe(404);
    expect(res.body.message).toBe("User not found");
  });

  it("should logout user and clear token", async () => {
    const mockUser = {
      isVerified: true,
      otp: "1234",
      save: jest.fn(),
    };
    User.findById.mockResolvedValue(mockUser);

    const res = await request(app).post("/logout").send({ userId: "64a5b7695fcd9b00125d64d8" });

    expect(mockUser.isVerified).toBe(false);
    expect(mockUser.otp).toBe(null);
    expect(mockUser.save).toHaveBeenCalled();
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("User logged out successfully");
  });

  it("should handle server error", async () => {
    User.findById.mockRejectedValue(new Error("DB error"));

    const res = await request(app).post("/logout").send({ userId: "64a5b7695fcd9b00125d64d8" });

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Internal Server Error");
  });
});
