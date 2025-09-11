const request = require("supertest");
const {createTestApp}=require("../../setUpTestApp")
const userController = require("../../../UserApplication/Controllers/userController");
const User = require("../../../Models/UserModel");
const HomeBanners = require("../../../Models/HomeBanners");

const app = createTestApp();
app.use((req, res, next) => {
  if (req.headers["x-user-id"]) {
    req.userId = req.headers["x-user-id"];
  }
  next();
});

app.get("/get-home-banners", userController.getHomeBanners);
jest.mock("../../../Models/UserModel");
jest.mock("../../../Models/HomeBanners");
const mockUserId="123";

describe("POST /logout", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });
  
  test("should return 404 if user not found", async () => {
    User.findById.mockResolvedValue(null);

    const res = await request(app).get("/get-home-banners").set("x-user-id", mockUserId);

    expect(User.findById).toHaveBeenCalledWith(mockUserId);
    expect(res.status).toBe(404);
    expect(res.body.message).toBe("User not found");
  });
  test("should check req.userId and fetch home banners and return 200 with sorted home banners list",async ()=>{

 User.findById.mockResolvedValue({ _id: mockUserId });

  const mockBanners = [
    { _id: "1", title: "Analogue Banner 1" },
    { _id: "2", title: "Analogue Banner 2" },
  ];

  const sortMock = jest.fn().mockResolvedValue(mockBanners);

  HomeBanners.find.mockReturnValue({
    sort: sortMock,
  });

  const res = await request(app).get("/get-home-banners").set("x-user-id", mockUserId);

  expect(User.findById).toHaveBeenCalledWith(mockUserId);
  expect(HomeBanners.find).toHaveBeenCalled();
  expect(sortMock).toHaveBeenCalledWith({ createdAt: -1 });
  expect(res.status).toBe(200);
  expect(res.body).toEqual(mockBanners);

  })
    test("should return 500 Internal Server Error if something goes wrong", async () => {
      User.findById.mockRejectedValue(new Error("DB failure"));
  
      const res = await request(app).get("/get-home-banners").set("x-user-id", mockUserId);
  
      expect(User.findById).toHaveBeenCalledWith(mockUserId);
      expect(res.status).toBe(500);
      expect(res.body.message).toBe("Server error");
    });
});