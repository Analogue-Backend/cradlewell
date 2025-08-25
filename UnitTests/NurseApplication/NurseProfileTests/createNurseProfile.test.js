const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const NurseModel = require("../../../Models/NurseModel");
const { handleFileUpload } = require("../../../middlewares/auth");
const nurseController = require("../../../NurseApplication/Controllers/nurseController");

jest.mock("../../../Models/NurseModel");
jest.mock("../../../middlewares/auth");

const app = createTestApp();
app.post("/createNurseProfile", (req, res) => {
  // inject nurseId (normally comes from auth middleware)
  req.nurseId = "mockNurseId";
  return nurseController.createNurseProfile(req, res);
});

describe("POST /createNurseProfile", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return 404 if nurse not found", async () => {
    NurseModel.findById.mockResolvedValue(null);

    const res = await request(app).post("/createNurseProfile").send({
      fullName: "Test Nurse",
      aadhaarNumber: "123456789012",
      gender: "Female",
      dob: "1990-01-01",
      qualification: "B.Sc Nursing",
      specialization: "Pediatrics",
      experience: "3 years",
      preferredWorkingHours: "9am-5pm",
      address: "Hyderabad",
      time: "10am",
      email: "swarna@nurse.com",
    });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Nurse not found");
  });

  test("should save profile and return success message", async () => {
    const mockNurse = { profile: {}, save: jest.fn().mockResolvedValue(true) };
    NurseModel.findById.mockResolvedValue(mockNurse);

    // mock file upload responses
    handleFileUpload.mockResolvedValueOnce("uploads/profile.jpg"); // image
    handleFileUpload.mockResolvedValueOnce("uploads/document.pdf"); // document

    const res = await request(app)
      .post("/createNurseProfile")
      .field("fullName", "Test Nurse")
      .field("aadhaarNumber", "234567890121")
      .field("gender", "Female")
      .field("dob", "1990-01-01")
      .field("qualification", "B.Sc Nursing")
      .field("specialization", "Pediatrics")
      .field("experience", "3 years")
      .field("preferredWorkingHours", "9am-5pm")
      .field("address", "Hyderabad")
      .field("time", "10am")
      .field("email", "swarna@nurse.com")
      .attach("image", Buffer.from("fake image"), "test.png")
      .attach("document", Buffer.from("fake document"), "doc.pdf");

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Your Deatils are Submitted");
    expect(mockNurse.save).toHaveBeenCalled();
  });

  test("should return 500 on server error", async () => {
    NurseModel.findById.mockRejectedValue(new Error("DB Error"));

    const res = await request(app).post("/createNurseProfile").send({
      fullName: "Test Nurse",
      aadhaarNumber: "123456789012",
      gender: "Female",
      dob: "1990-01-01",
      qualification: "B.Sc Nursing",
      specialization: "Pediatrics",
      experience: "3 years",
      preferredWorkingHours: "9am-5pm",
      address: "Hyderabad",
      time: "10am",
      email: "swarna@nurse.com",
    });

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Error creating Profile");
  });
});
