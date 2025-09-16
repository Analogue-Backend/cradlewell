const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const controller = require("../../../UserApplication/Controllers/nurseController"); 

jest.mock("../../../Models/SlotAssignmentModel");

const app = createTestApp();
app.put("/review/:dateId", controller.giveReview);

describe("PUT /review/:dateId", () => {
  const mockDateId = "date123";
  const mockBody = { rating: 4, reviewText: "Good service" };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if rating or reviewText is missing", async () => {
    const res = await request(app).put(`/review/${mockDateId}`).send({ rating: 5 });
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Rating and reviewText are required.");
  });

  test("should return 404 if slot assignment not found", async () => {
    SlotAssignment.findOne.mockResolvedValue(null);

    const res = await request(app)
      .put(`/review/${mockDateId}`)
      .send(mockBody);

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe("Date not found in any slot assignment.");
  });

  test("should return 404 if date not found in slot assignment", async () => {
    SlotAssignment.findOne.mockResolvedValue({
      dates: { id: jest.fn().mockReturnValue(null) }
    });

    const res = await request(app)
      .put(`/review/${mockDateId}`)
      .send(mockBody);

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe("Date not found.");
  });

  test("should submit review successfully", async () => {
    const mockSave = jest.fn().mockResolvedValue(true);
    const mockIdFunction = jest.fn().mockReturnValue({});

    SlotAssignment.findOne.mockResolvedValue({
      dates: { id: mockIdFunction },
      save: mockSave
    });

    const res = await request(app)
      .put(`/review/${mockDateId}`)
      .send(mockBody);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Review submitted successfully.");
    expect(mockIdFunction).toHaveBeenCalledWith(mockDateId);
    expect(mockSave).toHaveBeenCalled();
  });

  test("should handle server errors", async () => {
    SlotAssignment.findOne.mockImplementation(() => {
      throw new Error("Database error");
    });

    const res = await request(app)
      .put(`/review/${mockDateId}`)
      .send(mockBody);

    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe("Internal server error.");
  });
});
