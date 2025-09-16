const request = require("supertest");
const { createTestApp } = require('../../setUpTestApp')
const settingsController = require("../../../UserApplication/Controllers/settingsController"); 
const UserSubscription = require("../../../Models/UserSubscriptionModel");
const YogaSessions = require("../../../Models/YogaSessions");

jest.mock("../../../Models/UserSubscriptionModel");
jest.mock("../../../Models/YogaSessions");

const app = createTestApp();
app.use((req, res, next) => {
  req.userId = "user123"; 
  next();
});
app.get("/api/yoga/access", settingsController.getYogaAccess);

describe("GET /api/yoga/access", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 403 if no active subscription found", async () => {
    UserSubscription.findOne.mockReturnValue({
      populate: jest.fn().mockResolvedValue(null),
    });

    const res = await request(app).get("/api/yoga/access");

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      success: false,
      message: "No active subscription found",
    });
  });

  test("should return 403 if package does not include yoga", async () => {
    UserSubscription.findOne.mockReturnValue({
      populate: jest.fn().mockResolvedValue({
        carePackageId: { yogaEnabled: false },
      }),
    });

    const res = await request(app).get("/api/yoga/access");

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      success: false,
      message: "Yoga not available in your package",
    });
  });

  test("should return 200 with empty sessions if no upcoming sessions", async () => {
    UserSubscription.findOne.mockReturnValue({
      populate: jest.fn().mockResolvedValue({
        carePackageId: { yogaEnabled: true },
      }),
    });

    YogaSessions.find.mockReturnValue({
      sort: jest.fn().mockResolvedValue([]),
    });

    const res = await request(app).get("/api/yoga/access");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("Yoga access granted but no upcoming sessions");
    expect(res.body.sessions).toEqual([]);
  });

  it("should return 200 with sessions when available", async () => {
    const mockSessions = [
      { date: "2025-08-21", startTime: "09:00 AM" },
      { date: "2025-08-22", startTime: "10:00 AM" },
    ];

    UserSubscription.findOne.mockReturnValue({
      populate: jest.fn().mockResolvedValue({
        carePackageId: { yogaEnabled: true },
      }),
    });

    YogaSessions.find.mockReturnValue({
      sort: jest.fn().mockResolvedValue(mockSessions),
    });

    const res = await request(app).get("/api/yoga/access");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("Yoga access granted");
    expect(res.body.sessions).toEqual(mockSessions);
  });

  test("should return 500 if server error occurs", async () => {
    UserSubscription.findOne.mockImplementation(() => {
      throw new Error("DB error");
    });

    const res = await request(app).get("/api/yoga/access");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      success: false,
      message: "Server error",
    });
  });
});
