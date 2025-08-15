const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp"); 
const mongoose = require("mongoose");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const User = require("../../../Models/UserModel");

jest.mock("../../../Models/SlotAssignmentModel");
jest.mock("../../../Models/UserModel");

const { addNurseReviewToUser } = require("../../../NurseApplication/Controllers/forceCheckinsController");

describe("POST /add-nurse-review", () => {
  let app;

  beforeAll(() => {
    app = createTestApp();
    app.post("/add-nurse-review", addNurseReviewToUser);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if required fields are missing", async () => {
    const res = await request(app)
      .post("/add-nurse-review")
      .send({ reviewText: "Good service" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Missing required fields.");
  });

  test("should return 400 if review text is empty", async () => {
    const res = await request(app)
      .post("/add-nurse-review")
      .send({ subscriptionId: "sub1", dateId: "date1", reviewText: " " });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Review text cannot be empty.");
  });

  test("should return 404 if slot not found", async () => {
    SlotAssignment.findOne.mockResolvedValue(null);

    const res = await request(app)
      .post("/add-nurse-review")
      .send({ subscriptionId: "sub1", dateId: "date1", reviewText: "Nice" });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Slot not found.");
  });

  test("should return 404 if date not found", async () => {
    SlotAssignment.findOne.mockResolvedValue({
      dates: { id: jest.fn().mockReturnValue(null) },
    });

    const res = await request(app)
      .post("/add-nurse-review")
      .send({ subscriptionId: "sub1", dateId: "date1", reviewText: "Nice" });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Date not found.");
  });

  test("should return 404 if user not found", async () => {
    const mockDateEntry = { primaryNurse: "nurse1" };

    SlotAssignment.findOne.mockResolvedValue({
      userId: "user1",
      dates: { id: jest.fn().mockReturnValue(mockDateEntry) },
    });

    User.findById.mockResolvedValue(null);

    const res = await request(app)
      .post("/add-nurse-review")
      .send({ subscriptionId: "sub1", dateId: "date1", reviewText: "Nice" });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("User not found.");
  });

  test("should return 200 if review added successfully", async () => {
    const mockDateEntry = { primaryNurse: "nurse1" };

    SlotAssignment.findOne.mockResolvedValue({
      userId: "user1",
      dates: { id: jest.fn().mockReturnValue(mockDateEntry) },
    });

    const mockUser = {
      nurseReviews: [],
      save: jest.fn().mockResolvedValue(true),
    };

    User.findById.mockResolvedValue(mockUser);

    const res = await request(app)
      .post("/add-nurse-review")
      .send({ subscriptionId: "sub1", dateId: "date1", reviewText: "Nice" });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Review added successfully.");
    expect(mockUser.nurseReviews.length).toBe(1);
    expect(mockUser.save).toHaveBeenCalled();
  });
});
