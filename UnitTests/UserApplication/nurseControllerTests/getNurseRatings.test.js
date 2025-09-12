const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const User = require("../../../Models/UserModel");
const controller = require("../../../UserApplication/Controllers/nurseController");
const mongoose=require('mongoose')

jest.mock("../../../Models/SlotAssignmentModel");
jest.mock("../../../Models/UserModel");

const app = createTestApp();
app.use((req, res, next) => {
  if (req.headers["x-user-id"]) {
    req.userId = req.headers["x-user-id"];
  }
  next();
});

app.get("/get-nurse-ratings", controller.getNurseReviews);

const mockUserId = "64a5b7695fcd9b00125d64d8"; 


describe("GET /get-nurse-ratings", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if user is not logged in", async () => {
    const res = await request(app).get("/get-nurse-ratings");
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("User ID is required");
  });

   test("should return 200 with average rating", async () => {
    const mockResult = [{ _id: null, averageRating: 4.5 }];
    SlotAssignment.aggregate.mockResolvedValue(mockResult);

    const res = await request(app)
      .get("/get-nurse-ratings")
      .set("x-user-id", mockUserId);

    expect(SlotAssignment.aggregate).toHaveBeenCalledWith([
      { $unwind: "$dates" },
      {
        $match: {
          "dates.primaryNurse": new mongoose.Types.ObjectId(mockUserId),
          "dates.rating": { $ne: null }
        }
      },
      {
        $group: {
          _id: null,
          averageRating: { $avg: "$dates.rating" }
        }
      }
    ]);

    expect(res.status).toBe(200);
    expect(res.body.averageRating).toBe("4.50");
  });

  test("should return 200 with averageRating 0 if no ratings", async () => {
    SlotAssignment.aggregate.mockResolvedValue([]);

    const res = await request(app)
      .get("/get-nurse-ratings")
      .set("x-user-id", mockUserId);

    expect(res.status).toBe(200);
    expect(res.body.averageRating).toBe(0);
  });

  test("should return 500 Internal Server Error if something goes wrong", async () => {
    User.findById.mockRejectedValue(new Error("DB failure"));

    const res = await request(app)
      .get("/get-nurse-ratings")
      .set("x-user-id", "123");

    //   expect(User.findById).toHaveBeenCalledWith("123");
    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Internal server error");
  });
});
