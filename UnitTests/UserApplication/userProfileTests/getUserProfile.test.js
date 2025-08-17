const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const User = require("../../../Models/UserModel");
const userProfileController = require("../../../UserApplication/Controllers/userController");

jest.mock("../../../Models/UserModel");

const app = createTestApp();
const mockUserId = "64e0f15a6b34738c4c6a9d9a"

app.get("/profile", (req, res, next) => {
  req.userId = mockUserId; // simulate authenticated user
  next();
}, userProfileController.getUserProfile);

describe("GET /profile", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 404 if user not found", async () => {
    User.findById.mockResolvedValue(null);

    const response = await request(app).get("/profile");

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("User not found");
  });

  test("should return 200 and user profile if found", async () => {
    const mockProfile = {
      fullName: "Sravani",
      email: "sravani@example.com",
      address: "Hyderabad",
    };

    User.findById.mockResolvedValue({
      profile: mockProfile,
    });

    const response = await request(app).get("/profile");

    expect(response.statusCode).toBe(200);
    expect(response.body.profile).toEqual(mockProfile);
  });

  test("should handle server error and return 500", async () => {
    User.findById.mockRejectedValue(new Error("DB error"));

    const response = await request(app).get("/profile");

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Error fetching profile");
  });
});
