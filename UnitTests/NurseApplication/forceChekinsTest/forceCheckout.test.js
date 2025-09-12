const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const nurseSlotController = require("../../../NurseApplication/Controllers/forceCheckinsController");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const UserSubscriptionModel = require("../../../Models/UserSubscriptionModel");
const notificationModel = require("../../../Models/notificationModel");
const { handleFileUpload } = require("../../../middlewares/auth");

jest.mock("../../../Models/SlotAssignmentModel");
jest.mock("../../../Models/UserSubscriptionModel");
jest.mock("../../../Models/notificationModel");
jest.mock("../../../middlewares/auth", () => ({
  handleFileUpload: jest.fn(),
}));

const mockUserId = "user123";
const mockSubscriptionId = "sub123";
const mockDateId = "date123";

const app = createTestApp();

app.use((req, res, next) => {
  if (req.body.selfie) {
    req.files = { selfie: req.body.selfie };
  }
  next();
});

app.post("/force-checkout", nurseSlotController.forceCheckOut);

describe("POST /force-checkout", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 when required fields are missing", async () => {
    const res = await request(app)
      .post("/force-checkout")
      .send({ subscriptionId: mockSubscriptionId });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Missing required fields.");
  });

  test("should return 404 when slot not found", async () => {
    SlotAssignment.findOne.mockResolvedValue(null);

    const res = await request(app).post("/force-checkout").send({
      subscriptionId: mockSubscriptionId,
      dateId: mockDateId,
      latitude: "12.9",
      longitude: "77.6",
      selfie: "peru-ledhu",
    });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Slot not found.");
  });

  test("should return 404 when date not found", async () => {
    const mockSlot = {
      dates: { id: jest.fn().mockReturnValue(null) },
    };
    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app).post("/force-checkout").send({
      subscriptionId: mockSubscriptionId,
      dateId: mockDateId,
      latitude: "12.9",
      longitude: "77.6",
      selfie: "peru-ledhu",
    });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Date not found.");
  });

  test("should return 409 when already checked out", async () => {
    const mockDate = { isCheckoutCompleted: true };
    const mockSlot = {
      dates: { id: jest.fn().mockReturnValue(mockDate) },
    };
    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app).post("/force-checkout").send({
      subscriptionId: mockSubscriptionId,
      dateId: mockDateId,
      latitude: "12.9",
      longitude: "77.6",
      selfie: "peru-ledhu",
    });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe("Already checked out.");
  });

  test("should return 500 when selfie upload fails", async () => {
    const mockDate = { isCheckoutCompleted: false };
    const mockSlot = {
      dates: { id: jest.fn().mockReturnValue(mockDate) },
      save: jest.fn(),
    };
    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    handleFileUpload.mockResolvedValue(null);

    const res = await request(app).post("/force-checkout").send({
      subscriptionId: mockSubscriptionId,
      dateId: mockDateId,
      latitude: "12.9",
      longitude: "77.6",
      selfie: "peru-ledhu",
    });

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Selfie upload failed.");
  });

  test("should return 404 when user not found for subscription", async () => {
    const mockDate = { isCheckoutCompleted: false };
    const mockSlot = {
      dates: { id: jest.fn().mockReturnValue(mockDate) },
      save: jest.fn(),
    };
    SlotAssignment.findOne.mockResolvedValue(mockSlot);
    handleFileUpload.mockResolvedValue("selfie-url");

    UserSubscriptionModel.findById.mockReturnValue({
      populate: jest.fn().mockResolvedValue(null),
    });

    const res = await request(app).post("/force-checkout").send({
      subscriptionId: mockSubscriptionId,
      dateId: mockDateId,
      latitude: "12.9",
      longitude: "77.6",
      selfie: "peru-ledhu",
    });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("User not found for this subscription.");
  });

  test("should return 200 on successful force checkout", async () => {
    const mockDate = {
      isCheckoutCompleted: false,
      date: new Date(),
      timeSlot: "10:00 AM",
    };
    const mockSlot = {
      dates: { id: jest.fn().mockReturnValue(mockDate) },
      save: jest.fn(),
    };
    SlotAssignment.findOne.mockResolvedValue(mockSlot);
    handleFileUpload.mockResolvedValue("selfie-url");

    const mockUser = {
      _id: mockUserId,
      fcmToken: "token",
      fcmTokenType: "android",
    };

    UserSubscriptionModel.findById.mockReturnValue({
      populate: jest.fn().mockResolvedValue({ userId: mockUser }),
    });

    notificationModel.create.mockResolvedValue({});

    const res = await request(app).post("/force-checkout").send({
      subscriptionId: mockSubscriptionId,
      dateId: mockDateId,
      latitude: "12.9",
      longitude: "77.6",
      selfie: "peru-ledhu",
    });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Force checkout successful.");
    expect(res.body.selfieUrl).toBe("selfie-url");
  });

  test("should return 500 on unexpected error", async () => {
    SlotAssignment.findOne.mockRejectedValue(new Error("DB error"));

    const res = await request(app).post("/force-checkout").send({
      subscriptionId: mockSubscriptionId,
      dateId: mockDateId,
      latitude: "12.9",
      longitude: "77.6",
      selfie: "peru-ledhu",
    });

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Internal Server Error");
  });
});
