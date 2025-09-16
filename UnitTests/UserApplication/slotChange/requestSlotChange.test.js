const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const UserSubscriptionModel = require("../../../Models/UserSubscriptionModel");
const SlotChangeRequest = require("../../../Models/SlotChangeRequest");
const SlotChangeRequestController = require("../../../UserApplication/Controllers/slotChangeRequests");

jest.mock("../../../Models/UserSubscriptionModel");
jest.mock("../../../Models/SlotChangeRequest");

const app = createTestApp();

// inject mock userId into every request
app.use((req, res, next) => {
  req.userId = "user123";  
  next();
});

app.post('/api/request-slot-change', SlotChangeRequestController.requestSlotChange);

describe("POST /api/request-slot-change", () => {
  let subscriptionId = "sub123";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return 404 if subscription not found", async () => {
    UserSubscriptionModel.findById.mockResolvedValue(null);

    const res = await request(app)
      .post("/api/request-slot-change")
      .send({ subscriptionId, newTimeSlot: "10:00 AM" });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Subscription not found");
  });

  it("should return 400 if new slot is same as current", async () => {
    UserSubscriptionModel.findById.mockResolvedValue({
      _id: subscriptionId,
      selectedTimeSlot: "10:00 AM",
    });

    const res = await request(app)
      .post("/api/request-slot-change")
      .send({ subscriptionId, newTimeSlot: "10:00 AM" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("New slot is same as current slot");
  });

  it("should create slot change request successfully", async () => {
    UserSubscriptionModel.findById.mockResolvedValue({
      _id: subscriptionId,
      selectedTimeSlot: "09:00 AM",
    });

    SlotChangeRequest.create.mockResolvedValue({
      subscriptionId,
      userId: "user123",
      oldTimeSlot: "09:00 AM",
      newTimeSlot: "10:00 AM",
    });

    const res = await request(app)
      .post("/api/request-slot-change")
      .send({ subscriptionId, newTimeSlot: "10:00 AM" });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Slot change request submitted for admin approval");
    expect(SlotChangeRequest.create).toHaveBeenCalledWith({
      subscriptionId,
      userId: "user123",   // ✅ now matches
      oldTimeSlot: "09:00 AM",
      newTimeSlot: "10:00 AM",
    });
  });

  it("should return 500 if server error occurs", async () => {
    UserSubscriptionModel.findById.mockRejectedValue(new Error("DB error"));

    const res = await request(app)
      .post("/api/request-slot-change")
      .send({ subscriptionId, newTimeSlot: "10:00 AM" });

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Server error");
  });
});
