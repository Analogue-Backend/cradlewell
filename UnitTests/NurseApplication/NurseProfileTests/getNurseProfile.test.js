const request = require("supertest");
const { createTestApp } = require('../../setUpTestApp');
const NurseModel = require("../../../Models/NurseModel");
const nurseController = require('../../../NurseApplication/Controllers/nurseController')
jest.mock("../../../Models/NurseModel");

const app = createTestApp();
app.get('/getNurseProfile', nurseController.getNurseProfile);
describe("GET /getNurseProfile", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should return nurse profile when nurse exists", async () => {
    const mockProfile = { name: "Sravani", experience: 5 };
    const mockNurse = { profile: mockProfile };

    NurseModel.findById.mockResolvedValue(mockNurse);

    const response = await request(app)
      .get("/getNurseProfile")
      .set("Authorization", "Bearer dummy-token"); // ensure auth middleware sets req.nurseId

    expect(response.status).toBe(200);
    expect(response.body.profile).toEqual(mockProfile);
    expect(NurseModel.findById).toHaveBeenCalled();
  });

  it("should return 404 if nurse not found", async () => {
    NurseModel.findById.mockResolvedValue(null);

    const response = await request(app)
      .get("/getNurseProfile")
      .set("Authorization", "Bearer dummy-token");

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Nurse not found");
  });

  it("should return 500 on server error", async () => {
    NurseModel.findById.mockRejectedValue(new Error("DB error"));

    const response = await request(app)
      .get("/getNurseProfile")
      .set("Authorization", "Bearer dummy-token");

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Error fetching NurseProfile");
  });
});
