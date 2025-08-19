const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const reviewsController = require("../../../NurseApplication/Controllers/reviewsController");
const mongoose = require("mongoose");

jest.mock("../../../Models/SlotAssignmentModel");

describe("GET /getNurseReviews", () => {
  let app;

  beforeAll(() => {
    app = createTestApp();
    app.get("/getNurseReviews", reviewsController.getNurseReviews);
    jest.spyOn(mongoose.Types, "ObjectId").mockImplementation((id) => id); 
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if nurseId is missing", async () => {
    const res = await request(app).get("/getNurseReviews");
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Nurse ID is required" });
  });

  test("should return 404 if no reviews found", async () => {
    SlotAssignment.aggregate.mockResolvedValueOnce([]);

    const res = await request(app)
      .get("/getNurseReviews")
      .set("nurseId", "64e3b2d48f3a5a2f9c123456");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "No reviews found for this nurse" });
  });

  test("should return 200 with average rating if reviews found", async () => {
    SlotAssignment.aggregate.mockResolvedValueOnce([{ averageRating: 4.3333 }]);

    const res = await request(app)
      .get("/getNurseReviews")
      .set("nurseId", "64e3b2d48f3a5a2f9c123456");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ averageRating: "4.33" });
  });

  test("should return 500 on internal server error", async () => {
    SlotAssignment.aggregate.mockRejectedValueOnce(new Error("DB error"));

    const res = await request(app)
      .get("/getNurseReviews")
      .set("nurseId", "64e3b2d48f3a5a2f9c123456");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      message: "Internal server error",
      error: "DB error",
    });
  });
});
