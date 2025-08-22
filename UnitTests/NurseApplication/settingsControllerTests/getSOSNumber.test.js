

const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const settingsController = require("../../../NurseApplication/Controllers/settingsController");
const Settings = require("../../../Models/settingsModel");

jest.mock("../../../Models/settingsModel");

const app = createTestApp();
app.get("/getSosNumber", settingsController.getSosNumber);

describe("GET /getSosNumber", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return SOS number if settings exist", async () => {
    const mockSettings = {
      emergencyHotline: "1234567890"
    };

    Settings.findOne.mockResolvedValue(mockSettings);

    const res = await request(app).get("/getSosNumber");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      emergencyHotline: "1234567890"
    });
  });

  test("should return 404 if settings not found", async () => {
    Settings.findOne.mockResolvedValue(null);

    const res = await request(app).get("/getSosNumber");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: "Settings not found"
    });
  });

  test("should return 500 if an error occurs", async () => {
    Settings.findOne.mockRejectedValue(new Error("DB error"));

    const res = await request(app).get("/getSosNumber");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      success: false,
      message: "Server error"
    });
  });
});
