const request = require("supertest");
const {createTestApp}=require("../../setUpTestApp")
const userController = require("../../../UserApplication/Controllers/userController");
const User = require("../../../Models/UserModel");
const CarePackages = require("../../../Models/CarePackageModel");

const app = createTestApp();
app.use((req, res, next) => {
  req.userId = "64e0f15a6b34738c4c6a9d9a"; 
  next();
});

app.get("/user/care-packages", userController.getAllCarePackages);

jest.mock("../../../Models/UserModel");
jest.mock("../../../Models/CarePackageModel");

describe("getAllCarePackages", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 404 if user not found", async () => {
    User.findById.mockResolvedValue(null);

    const res = await request(app).get("/user/care-packages");

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe("User not found");
  });

  test("should return list of care packages", async () => {
    User.findById.mockResolvedValue({ _id: "64e0f15a6b34738c4c6a9d9a" });
    CarePackages.find.mockResolvedValue([
      { name: "Package A", price: 100 },
      { name: "Package B", price: 200 },
    ]);

    const res = await request(app).get("/user/care-packages");

    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBe(2);
    expect(res.body[0].name).toBe("Package A");
  });

  test("should handle internal server error", async () => {
    User.findById.mockRejectedValue(new Error("DB Error"));

    const res = await request(app).get("/user/care-packages");

    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe("Error fetching packages");
    expect(res.body.error).toBe("DB Error");
  });
});
