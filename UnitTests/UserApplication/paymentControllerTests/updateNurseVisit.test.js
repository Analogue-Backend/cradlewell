const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const nurseVisitController = require("../../../UserApplication/Controllers/nurseVisitController");
const UserSubscription = require("../../../Models/UserSubscriptionModel");

jest.mock("../../../Models/UserSubscriptionModel");

const app = createTestApp();
app.use((req, res, next) => {
  if (req.headers["x-user-id"]) {
    req.userId = req.headers["x-user-id"];
  }
  next();
});

app.post("/update-nurse-visit", nurseVisitController.updateNurseVisit);

const mockUserId = "123";
const subscriptionId = "123456";
const startDate = "2025-09-11";
const selectedTimeSlot = "10AM-12PM";

describe("POST /update-nurse-visit", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if startDate or selectedTimeSlot is missing", async () => {
    const res = await request(app)
      .post("/update-nurse-visit")
      .set("x-user-id", mockUserId)
      .send({ subscriptionId });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Start date and time slot are required.");
  });

  test("should return 404 if subscription not found", async () => {
    UserSubscription.findById.mockResolvedValue(null);

    const res = await request(app)
      .post("/update-nurse-visit")
      .set("x-user-id", mockUserId)
      .send({ subscriptionId, startDate, selectedTimeSlot });

    expect(UserSubscription.findById).toHaveBeenCalledWith(subscriptionId);
    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Subscription not found");
  });

  test("should return 404 if nurse already assigned", async () => {
    UserSubscription.findById.mockResolvedValue({
      _id: subscriptionId,
      isNurseAssigned: false,
    });

    const res = await request(app)
      .post("/update-nurse-visit")
      .set("x-user-id", mockUserId)
      .send({ subscriptionId, startDate, selectedTimeSlot });

    expect(res.status).toBe(404);
    expect(UserSubscription.findById).toHaveBeenCalledWith(subscriptionId);
    expect(res.body.message).toBe("Your nurse already assigned");
  });

  test("should return 403 if canUpdateNurseVisit is false", async () => {
    UserSubscription.findById.mockResolvedValue({
      _id: subscriptionId,
      isNurseAssigned: true,
      canUpdateNurseVisit: false,
    });

    const res = await request(app)
      .post("/update-nurse-visit")
      .set("x-user-id", mockUserId)
      .send({ subscriptionId, startDate, selectedTimeSlot });

    expect(res.status).toBe(403);
    expect(res.body.message).toBe(
      "You have already updated your nursevisit once."
    );
  });

  test("should return nurse update successful", async () => {
    const saveMock = jest.fn().mockResolvedValue();

    UserSubscription.findById.mockResolvedValue({
      _id: subscriptionId,
      duration: 10,
      isNurseAssigned: true,
      canUpdateNurseVisit: true,
      canUpdateNurseVisitCount: 0,
      save: saveMock,
    });

    const res = await request(app)
      .post("/update-nurse-visit")
      .set("x-user-id", mockUserId)
      .send({ subscriptionId, startDate, selectedTimeSlot });

    expect(saveMock).toHaveBeenCalled();
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Nurse visit updated successfully.");
    expect(res.body.data.selectedTimeSlot).toBe("10AM-12PM");
    expect(res.body.data.startDate).toBe("2025-09-11T00:00:00.000Z");
    expect(res.body.data.subscriptionId).toBe("123456");
    expect(res.body.data.canUpdateNurseVisit).toBe(false);
    expect(res.body.data.canUpdateNurseVisitCount).toBe(1);
  });

  test("should return 500 Internal Server Error if snything goes wrong", async () => {
    UserSubscription.findById.mockRejectedValue(new Error("DB failure"));

    const res = await request(app)
      .post("/update-nurse-visit")
      .set("x-user-id", mockUserId)
      .send({ subscriptionId, startDate, selectedTimeSlot });

    expect(UserSubscription.findById).toHaveBeenCalledWith(subscriptionId);
    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Internal server error.");
  });
});
