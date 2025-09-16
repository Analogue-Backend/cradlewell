
const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const paymentController = require("../../../UserApplication/Controllers/paymentController");
const UserSubscription = require("../../../Models/UserSubscriptionModel");

jest.mock("../../../Models/UserSubscriptionModel");

const app = createTestApp();
app.get("/getPausedDays", paymentController.getPausedDays);

describe("GET /getPausedDays", () => {
  const mockUserId = "user123";

  beforeEach(() => {
    jest.clearAllMocks();
  });
// it("should return 404 if no active subscription is found", async () => {
//   UserSubscription.findOne.mockResolvedValue(null);

//   const res = await request(app)
//     .get("/getPausedDays")
//     .set("userId", mockUserId); // simulates req.userId

//   expect(UserSubscription.findOne).toHaveBeenCalledWith({
//     userId: mockUserId,
//     paymentStatus: "paid",
//   });
// console.log(res.body)
//   expect(res.status).toBe(404);
//   expect(res.body).toEqual({ message: "No active subscription found" });
// });

  test("should return paused days if subscription has PauseDates", async () => {
    const mockSubscription = {
      pauseDates: [new Date("2025-01-01"), new Date("2025-02-15")],
    };

    UserSubscription.findOne.mockResolvedValue(mockSubscription);

    const res = await request(app)
      .get("/getPausedDays")
      .set("userId", mockUserId);

    expect(res.status).toBe(200);
    expect(res.body.totalPausedDays).toBe(2);
    expect(res.body.pauseDetails).toEqual([
      { pausedOn: "01 January 2025" },
      { pausedOn: "15 February 2025" },
    ]);
  });

  test("should return 500 if an error occurs", async () => {
    UserSubscription.findOne.mockRejectedValue(new Error("DB error"));

    const res = await request(app)
      .get("/getPausedDays")
      .set("userId", mockUserId);

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Failed to fetch paused days");
    expect(res.body.error).toBe("DB error");
  });
});
