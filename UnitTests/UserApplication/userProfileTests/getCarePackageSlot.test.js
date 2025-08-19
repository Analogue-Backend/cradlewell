const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const mongoose = require("mongoose");
const CarePackages = require("../../../Models/CarePackageModel"); 
const userController = require("../../../UserApplication/Controllers/userController");

jest.mock("../../../Models/CarePackageModel");

const app = createTestApp();
app.get("/care-packages/:id/slots", userController.getCarePackageSlots);

describe("GET /care-packages/:id/slots", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should return 200 and package slots if found", async () => {
    const mockPackage = {
      _id: new mongoose.Types.ObjectId(),
      name: "Basic Health Checkup",
      timeSlots: ["09:00 AM", "11:00 AM"]
    };

    CarePackages.findById.mockResolvedValue(mockPackage);

    const res = await request(app).get(`/care-packages/${mockPackage._id}/slots`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      packageId: mockPackage._id.toString(),
      name: "Basic Health Checkup",
      timeSlots: ["09:00 AM", "11:00 AM"]
    });
    expect(CarePackages.findById).toHaveBeenCalledWith(
      mockPackage._id.toString(),
      "name timeSlots"
    );
  });

  it("should return 404 if package not found", async () => {
    CarePackages.findById.mockResolvedValue(null);

    const res = await request(app).get(`/care-packages/${new mongoose.Types.ObjectId()}/slots`);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Care Package not found" });
  });

  it("should return 500 on server error", async () => {
    CarePackages.findById.mockRejectedValue(new Error("DB error"));

    const res = await request(app).get(`/care-packages/${new mongoose.Types.ObjectId()}/slots`);

    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty("message", "Server error");
    expect(res.body).toHaveProperty("error", "DB error");
  });
});
