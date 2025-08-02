const request = require("supertest");
const { createTestApp } = require('../../setUpTestApp')
const NurseModel = require("../../../Models/NurseModel");
const validation = require("../../../middlewares/validation");
const { handleFileUpload }= require("../../../middlewares/auth");
const nurseController = require("../../../NurseApplication/Controllers/nurseController");

jest.mock("../../../Models/NurseModel");
jest.mock("../../../middlewares/validation");
jest.mock("../../../middlewares/auth");

const app = createTestApp();
app.post("/createNurseProfile", nurseController.createNurseProfile);

// Mocking the NurseModel and validation methods    

describe("POST /createNurseProfile", () => {
//   let token = "mocked-jwt-token";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return 404 if nurse not found", async () => {
    NurseModel.findById.mockResolvedValue(null);

    const res = await request(app)
      .post("/createNurseProfile")
    //   .set("Authorization", `Bearer ${token}`)
      .send({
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
        email: "swarna@nurse.com"
      });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Nurse not found");
  });

  test("should return 400 if validation fails", async () => {
    NurseModel.findById.mockResolvedValue({});

    validation.requiredFeilds.mockReturnValue("Full name is required");

    const res = await request(app)
      .post("/createNurseProfile")
    //   .set("Authorization", `Bearer ${token}`)
      .send({
        fullName: "",
        aadhaarNumber: "123456789012",
        gender: "Female",
        dob: "1990-01-01",
        qualification: "B.Sc Nursing",
        specialization: "Pediatrics",
        experience: "3 years",
        preferredWorkingHours: "9am-5pm",
        address: "Hyderabad",
        time: "10am",
        email: "swarna@nurse.com"
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Full name is required");
  });

  test("should save profile and return success message", async () => {
    const mockNurse = {
      profile: {},
      save: jest.fn().mockResolvedValue(true),
    };

    NurseModel.findById.mockResolvedValue(mockNurse);

    validation.requiredFeilds.mockReturnValue(undefined);
    validation.validEmail.mockReturnValue(undefined);
    validation.validateName.mockReturnValue(undefined);
    validation.validateDOB.mockReturnValue(undefined);
    validation.validateAddress.mockReturnValue(undefined);

    handleFileUpload.mockResolvedValue("uploads/profile.jpg");

    const res = await request(app)
      .post("/createNurseProfile")
    //   .set("Authorization", `Bearer ${token}`)
      .send({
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
        email: "swarna@nurse.com"
      });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Your Deatils are Submitted");
    expect(mockNurse.save).toHaveBeenCalled();
  });

  test("should return 500 on server error", async () => {
    NurseModel.findById.mockRejectedValue(new Error("DB Error"));

    const res = await request(app)
      .post("/createNurseProfile")
    //   .set("Authorization", `Bearer ${token}`)
      .send({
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
        email: "swarna@nurse.com"
      });

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Error creating Profile");
  });
});
