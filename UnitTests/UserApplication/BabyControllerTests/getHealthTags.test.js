const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const ReviewTag = require("../../../Models/reviewTag");
const User = require("../../../Models/UserModel");

const babyController = require("../../../UserApplication/Controllers/babyController");

jest.mock("../../../Models/ReviewTag");
jest.mock("../../../Models/UserModel");

const app = createTestApp();
app.use((req, res, next) => {
  if (req.headers["x-user-id"]) {
    req.userId = req.headers["x-user-id"];
  }
  next();
});

app.get("/health-tags", babyController.getAllReviewTags);
const mockUserId = "64a5b7695fcd9b00125d64d8";

describe("GET /health-tags", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });
  beforeEach(() => {
    ReviewTag.find = jest.fn();
  });

  test("should return 200 and empty array if no tags", async () => {
    const sortMock = jest.fn().mockResolvedValue([]);
    ReviewTag.find.mockReturnValue({ sort: sortMock });

    const res = await request(app).get("/health-tags");

    expect(ReviewTag.find).toHaveBeenCalled();
    expect(sortMock).toHaveBeenCalledWith({ createdAt: -1 });
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("No review tags available");
    expect(res.body.data).toEqual([]);
  });

  test("should return 200 with tags", async () => {
    const mockTags = [{ name: "Charan's Review" }];
    const sortMock = jest.fn().mockResolvedValue(mockTags);
    ReviewTag.find.mockReturnValue({ sort: sortMock });

    const res = await request(app).get("/health-tags");

    expect(ReviewTag.find).toHaveBeenCalled();
    expect(sortMock).toHaveBeenCalledWith({ createdAt: -1 });
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Review tags fetched successfully");
    expect(res.body.data[0].name).toBe("Charan's Review");
  });
  test("should return 500 Internal Server Error if something goes wrong", async () => {
    const sortMock = jest.fn().mockRejectedValue(new Error("DB failure"));
    ReviewTag.find = jest.fn().mockReturnValue({ sort: sortMock });

    const res = await request(app)
      .get("/health-tags")
      .set("x-user-id", mockUserId);

    expect(ReviewTag.find).toHaveBeenCalled();
    expect(sortMock).toHaveBeenCalledWith({ createdAt: -1 });
    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Internal server error");
  });
});
