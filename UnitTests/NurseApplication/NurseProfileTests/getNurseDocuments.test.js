const request = require('supertest');
const { createTestApp } = require("../../setUpTestApp");
const nurse = require("../../../Models/NurseModel")
const nurseController = require("../../../NurseApplication/Controllers/nurseController");
jest.mock("../../../Models/NurseModel");
const app = createTestApp();
app.get('/getNurseDocuments/:id',nurseController.getNurseDocuments);

describe("get  /getNurseDocuments/:id", () =>{
    beforeEach(() => {
    jest.clearAllMocks();
  });


 test("should return 400 if nurse not found", async () => {
    nurse.findById.mockResolvedValue(null); 

    const res = await request(app).get('/getNurseDocuments/689c2b772e557f3ccf4e9165');

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Nurse Not Found");
  });

  test("should return 500 if an error occurs", async () => {
    nurse.findById.mockRejectedValue(new Error("DB error"));

    const res = await request(app).get('/getNurseDocuments/689c2b772e557f3ccf4e9165');

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Internal Server error");
  });

  test("should return 200 with nurse document if found", async () => {
    nurse.findById.mockResolvedValue({
      profile: { documents : "nursedocuments" }
    });
    const res = await request(app).get('/getNurseDocuments/689c2b772e557f3ccf4e9165');
    expect(res.status).toBe(200);
    
  });
});
