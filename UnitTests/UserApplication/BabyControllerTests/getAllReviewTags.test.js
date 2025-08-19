const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const ReviewTag = require("../../../Models/reviewTag");
const reviewController = require("../../../UserApplication/Controllers/babyController");

jest.mock("../../../Models/reviewTag");

const app = createTestApp();
app.get("/review-tags", reviewController.getAllReviewTags);

describe("GET /review-tags", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

test("should return all review tags successfully", async () => {

  const mockTags = [
    { _id: "tag1", name: "Good Service", createdAt: new Date().toISOString() },
    { _id: "tag2", name: "Excellent", createdAt: new Date().toISOString() }
  ];

  ReviewTag.find.mockReturnValue({
    sort: jest.fn().mockResolvedValue(mockTags)
  });

  const res = await request(app).get("/review-tags");

  expect(res.statusCode).toBe(200);
  expect(res.body.message).toBe("Review tags fetched successfully");
  expect(res.body.data).toEqual(mockTags);
});


test("should return empty array if no review tags found", async () => {
  ReviewTag.find.mockReturnValue({
    sort: jest.fn().mockResolvedValue([])
  });

  const res = await request(app).get("/review-tags");

  expect(res.statusCode).toBe(200);
  expect(res.body.message).toBe("No review tags available");
  expect(res.body.data).toEqual([]);
});
  test("should return 500 if server error occurs", async () => {
    ReviewTag.find.mockImplementation(() => {
      throw new Error("Database error");
    });

    const res = await request(app).get("/review-tags");

    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe("Internal server error");
    expect(res.body.success).toBe(false);
  });

});
