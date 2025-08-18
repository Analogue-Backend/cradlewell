const request = require("supertest");
const { createTestApp } = require('../../setUpTestApp');
const CarePackage = require("../../../Models/CarePackageModel");
const nurseController = require("../../../NurseApplication/Controllers/nurseController");
jest.mock("../../../Models/CarePackageModel");

describe("GET /getTimeSlotsByDuration/:preferredWorkingHours", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  const app = createTestApp();
  app.get("/getTimeSlotsByDuration/:preferredWorkingHours", nurseController.getTimeSlotsByDuration);

  test("should return time slots for valid preferredWorkingHours", async () => {
    const mockPackages = [
      { timeSlots: ["10:00 AM", "11:00 AM"] },
      { timeSlots: ["11:00 AM", "12:00 PM"] },
    ];

    CarePackage.find.mockResolvedValue(mockPackages);

    const response = await request(app).get(
      "/getTimeSlotsByDuration/3"
    );

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.timeSlots).toEqual(["10:00 AM", "11:00 AM", "12:00 PM"]);
    expect(CarePackage.find).toHaveBeenCalledWith({ duration: "3" });
  });

  test("should return empty array if no packages are found", async () => {
    CarePackage.find.mockResolvedValue([]);

    const response = await request(app).get(
      "/getTimeSlotsByDuration/5"
    );

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.timeSlots).toEqual([]);
  });

  test("should return 500 on Internal Server Error", async () => {
    CarePackage.find.mockRejectedValue(new Error("DB Error"));

    const response = await request(app).get(
      "/getTimeSlotsByDuration/3"
    );

    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Internal server error");
  });
});
