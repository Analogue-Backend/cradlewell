const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp")
const { getNeedHelp } = require("../../../UserApplication/Controllers/settingsController");
const Settings = require("../../../Models/settingsModel");

jest.mock("../../../Models/settingsModel");

const app = createTestApp();
app.get("/api/settings/need-help", getNeedHelp);

describe("GET /api/settings/need-help", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 404 if settings not found", async () => {
    Settings.findOne.mockResolvedValue(null);

    const res = await request(app).get("/api/settings/need-help");

    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: "Settings not found",
    });
  });

  test("should return 200 with need help details when settings exist", async () => {
    const mockSettings = {
      emailSupport: "support@example.com",
      contactSupport: "123-456-7890",
      emergencyHotline: "911",
    };

    Settings.findOne.mockResolvedValue(mockSettings);

    const res = await request(app).get("/api/settings/need-help");

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      emailSupport: mockSettings.emailSupport,
      contactSupport: mockSettings.contactSupport,
      emergencyHotline: mockSettings.emergencyHotline,
    });
  });

  test("should return 500 if there is a server error", async () => {
    Settings.findOne.mockRejectedValue(new Error("DB error"));

    const res = await request(app).get("/api/settings/need-help");

    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({
      success: false,
      message: "Server error",
    });
  });
});
