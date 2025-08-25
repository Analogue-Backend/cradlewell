const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const mongoose = require('mongoose')
const { getNurseReviews } = require("../../../NurseApplication/Controllers/reviewsController");
const SlotAssignmentModel = require("../../../Models/SlotAssignmentModel");


jest.mock("../../../Models/SlotAssignmentModel");

const app = createTestApp();
app.get("/nurse/reviews", (req, res) => {
  req.nurseId = req.query.nurseId; 
  return getNurseReviews(req, res);
});

describe("GET /nurse/reviews - getNurseReviews", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if nurseId is missing", async () => {
    const res = await request(app).get("/nurse/reviews");
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Nurse ID is required");
  });

  test("should return 404 if no reviews found for nurse", async () => {
    SlotAssignmentModel.aggregate.mockResolvedValue([]);
    const nurseId = new mongoose.Types.ObjectId();

    const res = await request(app).get(`/nurse/reviews?nurseId=${nurseId}`);
    expect(res.status).toBe(404);
    expect(res.body.message).toBe("No reviews found for this nurse");
  });

  test("should return average rating if reviews are found", async () => {
    SlotAssignmentModel.aggregate.mockResolvedValue([
      { averageRating: 4.3333 }
    ]);
    const nurseId = new mongoose.Types.ObjectId();

    const res = await request(app).get(`/nurse/reviews?nurseId=${nurseId}`);
    expect(res.status).toBe(200);
    expect(res.body.averageRating).toBe("4.33");
  });

  test("should return 500 if database error occurs", async () => {
    SlotAssignmentModel.aggregate.mockRejectedValue(new Error("DB error"));
    const nurseId = new mongoose.Types.ObjectId();

    const res = await request(app).get(`/nurse/reviews?nurseId=${nurseId}`);
    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Internal server error");
    expect(res.body.error).toBe("DB error");
  });
});
