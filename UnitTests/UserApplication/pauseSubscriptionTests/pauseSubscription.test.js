const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp")
const pauseSubscriptionController = require("../../../UserApplication/Controllers/pauseSubscription"); 
const UserSubscription = require("../../../Models/UserSubscriptionModel");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const NurseModel = require("../../../Models/NurseModel");
const UserModel = require("../../../Models/UserModel");
const BabyModel = require("../../../Models/BabyModel");

jest.mock("../../../Models/UserSubscriptionModel");
jest.mock("../../../Models/SlotAssignmentModel");
jest.mock("../../../Models/NurseModel");
jest.mock("../../../Models/UserModel");
jest.mock("../../../Models/BabyModel");

const app = createTestApp();

app.post("/api/pauseSubscription/:subscriptionId", pauseSubscriptionController.pauseSubscription);

describe("POST /api/pauseSubscription/:subscriptionId", () => {
  let subscriptionId = "sub123";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return 400 if pauseDates is missing", async () => {
    const res = await request(app)
      .post(`/api/pauseSubscription/${subscriptionId}`)
      .send({});
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Pause dates are required");
  });

  it("should return 400 if more than 3 pause dates provided", async () => {
    const res = await request(app)
      .post(`/api/pauseSubscription/${subscriptionId}`)
      .send({ pauseDates: ["2025-08-20", "2025-08-21", "2025-08-22", "2025-08-23"] });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("You can only pause up to 3 dates");
  });

  it("should return 404 if subscription not found", async () => {
    UserSubscription.findById.mockResolvedValue(null);

    const res = await request(app)
      .post(`/api/pauseSubscription/${subscriptionId}`)
      .send({ pauseDates: ["2025-08-20"] });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Subscription not found");
  });

  it("should return 400 if pauseDates outside subscription period", async () => {
    UserSubscription.findById.mockResolvedValue({
      _id: subscriptionId,
      startDate: new Date("2025-08-01"),
      endDate: new Date("2025-08-10"),
      pauseDates: [],
    });

    const res = await request(app)
      .post(`/api/pauseSubscription/${subscriptionId}`)
      .send({ pauseDates: ["2025-08-20"] });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("No valid pause dates within subscription period");
  });

  it("should return 400 if all provided dates already paused", async () => {
    const pauseDate = new Date("2025-08-05");
    UserSubscription.findById.mockResolvedValue({
      _id: subscriptionId,
      startDate: new Date("2025-08-01"),
      endDate: new Date("2025-08-10"),
      pauseDates: [pauseDate],
    });

    const res = await request(app)
      .post(`/api/pauseSubscription/${subscriptionId}`)
      .send({ pauseDates: ["2025-08-05"] });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("All provided dates are already paused");
  });

  it("should successfully pause subscription and extend endDate", async () => {
    const subscription = {
      _id: subscriptionId,
      userId: "user123",
      babyId: "baby123",
      startDate: new Date("2025-08-01"),
      endDate: new Date("2025-08-10"),
      selectedTimeSlot: "09:00 AM",
      pauseDates: [],
      save: jest.fn().mockResolvedValue(true),
    };

    const slotAssignment = {
      dates: [{ primaryNurse: "nurse123" }],
      save: jest.fn().mockResolvedValue(true),
    };

    UserSubscription.findById.mockResolvedValue(subscription);
    SlotAssignment.findOne.mockResolvedValue(slotAssignment);
    NurseModel.findById.mockResolvedValue({ profile: { fullName: "Nurse Joy" } });
    UserModel.findById.mockResolvedValue({ _id: "user123" });
    BabyModel.findById.mockResolvedValue({ _id: "baby123" });

    const res = await request(app)
      .post(`/api/pauseSubscription/${subscriptionId}`)
      .send({ pauseDates: ["2025-08-05"] });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Subscription paused successfully");
    expect(subscription.save).toHaveBeenCalled();
    expect(slotAssignment.save).toHaveBeenCalled();
  });

  it("should return 500 if unexpected error occurs", async () => {
    UserSubscription.findById.mockRejectedValue(new Error("DB error"));

    const res = await request(app)
      .post(`/api/pauseSubscription/${subscriptionId}`)
      .send({ pauseDates: ["2025-08-05"] });

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Server error");
  });
});
