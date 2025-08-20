const request = require("supertest");
const {createTestApp} = require("../../setUpTestApp")
const settingsController = require("../../../UserApplication/Controllers/settingsController");
const Settings = require("../../../Models/settingsModel");

jest.mock("../../../Models/settingsModel");

const app = createTestApp();
app.get("/settings", settingsController.getSettings);

describe("GET /settings", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 200 and settings if found", async () => {
    const mockSettings = {
      aboutUs: "About Us text",
      termsAndConditions: "T&C text",
      exchangePolicy: "Privacy Policy text",
    };

    Settings.findOne.mockResolvedValue(mockSettings);

    const res = await request(app).get("/settings");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      aboutUs: mockSettings.aboutUs,
      termsAndConditions: mockSettings.termsAndConditions,
      privacyPolicy: mockSettings.exchangePolicy,
    });
  });

  test("should return 404 if settings not found", async () => {
    Settings.findOne.mockResolvedValue(null);

    const res = await request(app).get("/settings");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: "Settings not found",
    });
  });

  test("should return 500 if an error occurs", async () => {
    Settings.findOne.mockRejectedValue(new Error("DB error"));

    const res = await request(app).get("/settings");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      success: false,
      message: "Server error",
    });
  });
});
