const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const settingsController = require("../../../NurseApplication/Controllers/settingsController");
const Settings = require("../../../Models/settingsModel");

jest.mock("../../../Models/settingsModel");

const app = createTestApp();
app.get("/settings", settingsController.getSettings);

describe("GET /settings", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 200 and settings when found", async () => {
    const mockSettings = {
      termsAndConditions: "These are the fake terms",
      exchangePolicy: "This is the a fake privacy policy",
    };

    Settings.findOne.mockResolvedValue(mockSettings);

    const res = await request(app).get("/settings");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      termsAndConditions: "These are the fake terms",
      privacyPolicy: "This is the a fake privacy policy",
    });
    expect(Settings.findOne).toHaveBeenCalledTimes(1);
  });

  test("should return 404 if settings not found", async () => {
    Settings.findOne.mockResolvedValue(null);

    const res = await request(app).get("/settings");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: "Settings not found",
    });
    expect(Settings.findOne).toHaveBeenCalledTimes(1);
  });

  test("should return 500 on server error", async () => {
    Settings.findOne.mockRejectedValue(new Error("DB error"));

    const res = await request(app).get("/settings");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      success: false,
      message: "Server error",
    });
    expect(Settings.findOne).toHaveBeenCalledTimes(1);
  });
});
