const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const UserSubscription = require("../../../Models/UserSubscriptionModel");
const subscriptionController = require("../../../UserApplication/Controllers/cancelSubscription");

jest.mock("../../../Models/UserSubscriptionModel");

const app = createTestApp();
app.use((req, res, next) => {
  req.userId = req.header("userId"); 
  next();
});

app.get("/subscription/status", subscriptionController.getSubscriptionStatus);

describe("GET /subscription/status", () => {
  const mockUserId = "user123";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return 404 if no subscription found", async () => {
    UserSubscription.findOne.mockReturnValue({
      sort: jest.fn().mockResolvedValue(null),
    });

    const res = await request(app)
      .get("/subscription/status")
      .set("userId", mockUserId);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("No active subscription found");
  });

  test("should return 400 if subscription has no expiry date", async () => {
    UserSubscription.findOne.mockReturnValue({
      sort: jest.fn().mockResolvedValue({ endDate: null, expiresAt: null }),
    });

    const res = await request(app)
      .get("/subscription/status")
      .set("userId", mockUserId);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Subscription has no expiry date");
  });

  test("should return expired message if endDate has passed", async () => {
    const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000); 
    UserSubscription.findOne.mockReturnValue({
      sort: jest.fn().mockResolvedValue({ endDate: pastDate }),
    });

    const res = await request(app)
      .get("/subscription/status")
      .set("userId", mockUserId);

    expect(res.status).toBe(200);
    expect(res.body.subscription.statusMessage).toBe("Your subscription has expired");
  });

  test("should return future expiry message", async () => {
    const futureDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); 
    UserSubscription.findOne.mockReturnValue({
      sort: jest.fn().mockResolvedValue({ endDate: futureDate }),
    });

    const res = await request(app)
      .get("/subscription/status")
      .set("userId", mockUserId);

    expect(res.status).toBe(200);
    expect(res.body.subscription.statusMessage).toBe("Your subscription will expire in 2 days");
  });

//   test("should return 500 on server error", async () => {
//     UserSubscription.findOne.mockImplementation(() => {
//       throw new Error("DB error");
//     });

//     const res = await request(app)
//       .get("/subscription/status")
//       .set("userId", mockUserId);

//     expect(res.status).toBe(500);
//     expect(res.body.success).toBe(false);
//     expect(res.body.message).toBe("Server error");
//   });
});
