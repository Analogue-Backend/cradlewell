const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const mongoose = require("mongoose");
const settingsController = require("../../../NurseApplication/Controllers/settingsController");
const Settings = require("../../../Models/settingsModel");

jest.mock("../../../Models/settingsModel");

const app = createTestApp();
app.get("/api/need-help", settingsController.getNeedHelp);

describe("GET /api/need-help", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 200 and need help settings if found", async () => {
    const mockSettings = {
      emailSupport: "support@test.com",
      contactSupport: "+91-9999999999",
      emergencyHotline: "108"
    };

    Settings.findOne.mockResolvedValue(mockSettings);

    const res = await request(app).get("/api/need-help");

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual(mockSettings);
    expect(Settings.findOne).toHaveBeenCalledTimes(1);
  });

  test("should return 404 if settings not found", async () => {
    Settings.findOne.mockResolvedValue(null);

    const res = await request(app).get("/api/need-help");

    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: "Settings not found"
    });
  });

  test("should return 500 if server error occurs", async () => {
    Settings.findOne.mockRejectedValue(new Error("DB error"));

    const res = await request(app).get("/api/need-help");

    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({
      success: false,
      message: "Server error"
    });
  });
});
