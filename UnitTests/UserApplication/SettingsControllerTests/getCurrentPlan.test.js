const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp")
const settingsController = require("../../../UserApplication/Controllers/settingsController"); 
const SlotAssignment = require("../../../Models/SlotAssignmentModel");


jest.mock("../../../Models/SlotAssignmentModel");
jest.mock("../../../Models/UserSubscriptionModel");

const app = createTestApp();
app.use((req, res, next) => {
  req.userId = "user123"; 
  next();
});
app.get("/api/current-plan", settingsController.getCurrentPlan);

describe("GET /api/current-plan", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 404 if no slot found", async () => {
    SlotAssignment.findOne.mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      populate: jest.fn().mockResolvedValue(null),
    });

    const res = await request(app).get("/api/current-plan");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "No active plan found" });
  });

  test("should return 404 if subscription is missing in slot", async () => {
    SlotAssignment.findOne.mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      populate: jest.fn().mockResolvedValue({ subscriptionId: null }),
    });

    const res = await request(app).get("/api/current-plan");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Subscription details not found" });
  });

  test("should return 404 if subscription has expired", async () => {
    const expiredSubscription = {
      _id: "sub123",
      expiresAt: new Date(Date.now() - 86400000), 
    };

    SlotAssignment.findOne.mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      populate: jest.fn().mockResolvedValue({
        subscriptionId: expiredSubscription,
      }),
    });

    const res = await request(app).get("/api/current-plan");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Subscription has expired" });
  });

  test("should return active subscription with correct details", async () => {
    const activeSubscription = {
      _id: "sub123",
      expiresAt: new Date(Date.now() + 5 * 86400000), 
      amountPaid: 5000, 
    };

    const slot = {
      packageName: "Gold Plan",
      timeSlot: "09:00 AM",
      subscriptionId: activeSubscription,
    };

    SlotAssignment.findOne.mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      populate: jest.fn().mockResolvedValue(slot),
    });

    const res = await request(app).get("/api/current-plan");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      packageName: "Gold Plan",
      timeSlot: "09:00 AM",
      daysLeft: 5,
      subscriptionId: "sub123",
      price: 50,
      status: "Active",
    });
  });

  test("should return 500 if server error occurs", async () => {
    SlotAssignment.findOne.mockImplementation(() => {
      throw new Error("DB error");
    });

    const res = await request(app).get("/api/current-plan");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ message: "Server error" });
  });
});
