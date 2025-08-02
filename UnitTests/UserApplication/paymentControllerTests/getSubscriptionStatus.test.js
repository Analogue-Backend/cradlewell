const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const paymentController = require("../../../UserApplication/Controllers/paymentController");
const UserSubscription = require("../../../Models/UserSubscriptionModel");
const mongoose = require("mongoose");

jest.mock("../../../Models/UserSubscriptionModel");

const app = createTestApp();
app.get("/getSubscriptionStatus", (req, res, next) => {
  req.userId = new mongoose.Types.ObjectId();
  return paymentController.getSubscriptionStatus(req, res, next);
});

describe("GET /getSubscriptionStatus", () => {
  const mockUserId = new mongoose.Types.ObjectId();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return 200 and list of active subscriptions", async () => {
    const mockSubscriptions = [
      {
        carePackageId: {
          name: "Basic Care",
          duration: 2,
        },
        selectedTimeSlot: "10:00 AM - 12:00 PM",
        babyId: {
          name: "Baby A",
        },
        startDate: new Date("2025-08-01"),
        endDate: new Date("2025-08-03"),
      },
    ];

    UserSubscription.find.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockSubscriptions),
      }),
    });

    const res = await request(app)
      .get("/getSubscriptionStatus")
      .set("Authorization", "Bearer mockToken");

    expect(res.status).toBe(200);
    expect(res.body.subscriptions).toBeDefined();
    expect(res.body.subscriptions[0].carePackage).toBe("Basic Care");
    expect(res.body.subscriptions[0].babyName).toBe("Baby A");
    expect(res.body.subscriptions[0]).toHaveProperty("daysLeft");
  });

  test("should return 404 if no subscriptions found", async () => {
    UserSubscription.find.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        populate: jest.fn().mockResolvedValue([]),
      }),
    });

    const res = await request(app)
      .get("/getSubscriptionStatus")
      .set("Authorization", "Bearer mockToken");

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("No active subscriptions found");
  });

  test("should return 500 on error", async () => {
    UserSubscription.find.mockImplementation(() => {
      throw new Error("Database error");
    });

    const res = await request(app)
      .get("/getSubscriptionStatus")
      .set("Authorization", "Bearer mockToken");

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Failed to fetch subscription status");
  });
});
