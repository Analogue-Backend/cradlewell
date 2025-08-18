const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const UserSubscription = require("../../../Models/UserSubscriptionModel");
const SubscriptionDeleteRequest = require("../../../Models/subscriptionDeleteRequests");
const userController = require("../../../UserApplication/Controllers/cancelSubscription"); 

jest.mock("../../../Models/UserSubscriptionModel");
jest.mock("../../../Models/subscriptionDeleteRequests");

const app = createTestApp();
  app.use((req, res, next) => {
  req.userId = req.header("userId"); 
  next();
});
app.post("/subscription/cancel", userController.requestCancelSubscription);

describe("POST /subscription/cancel", () => {
  const mockUserId = "user123";
  const mockSubscriptionId = "sub123";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return 404 if subscription not found", async () => {
    UserSubscription.findById.mockResolvedValue(null);

    const res = await request(app)
      .post("/subscription/cancel")
      .set("userId", mockUserId)
      .send({ subscriptionId: mockSubscriptionId });

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe("Subscription not found");
  });

  test("should return 400 if cancellation request already pending", async () => {
    UserSubscription.findById.mockResolvedValue({ _id: mockSubscriptionId });
    SubscriptionDeleteRequest.findOne.mockResolvedValue({
      _id: "req1",
      status: "pending"
    });

    const res = await request(app)
      .post("/subscription/cancel")
      .set("userId", mockUserId)
      .send({ subscriptionId: mockSubscriptionId });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Cancellation request already pending");
  });

  test("should return 200 if cancellation request is created successfully", async () => {
    UserSubscription.findById.mockResolvedValue({ _id: mockSubscriptionId });
    SubscriptionDeleteRequest.findOne.mockResolvedValue(null);
    SubscriptionDeleteRequest.create.mockResolvedValue({
      _id: "newReq",
      subscriptionId: mockSubscriptionId,
      userId: mockUserId
    });

    const res = await request(app)
      .post("/subscription/cancel")
      .set("userId", mockUserId)
      .send({ subscriptionId: mockSubscriptionId });

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Cancellation request submitted");
    expect(SubscriptionDeleteRequest.create).toHaveBeenCalledWith({
      subscriptionId: mockSubscriptionId,
      userId: mockUserId
    });
  });

  test("should return 500 if a server error occurs", async () => {
    UserSubscription.findById.mockImplementation(() => {
      throw new Error("Database error");
    });

    const res = await request(app)
      .post("/subscription/cancel")
      .set("userId", mockUserId)
      .send({ subscriptionId: mockSubscriptionId });

    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe("Server error");
  });
});
