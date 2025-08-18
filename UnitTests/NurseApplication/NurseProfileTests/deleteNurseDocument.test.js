const request = require("supertest");
const { createTestApp} = require('../../setUpTestApp')
const NurseModel = require("../../../Models/NurseModel");
const nurseController = require("../../../NurseApplication/Controllers/nurseController");
const {deleteFile }= require("../../../middlewares/auth");

jest.mock("../../../Models/NurseModel")
jest.mock("../../../middlewares/auth", () => ({
  ...jest.requireActual("../../../middlewares/auth"), 
  deleteFile: jest.fn(), 
}));

const app = createTestApp();
app.delete("/nurse/document", nurseController.deleteNurseDocument);

describe("DELETE /deleteNurseDocument", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

 test("should delete document successfully", async () => {
    const mockNurse = {
      profile: { document: ["doc1.pdf", "doc2.pdf"] },
      save: jest.fn().mockResolvedValue(true)
    };
    jest.spyOn(NurseModel, "findById").mockResolvedValue(mockNurse);

    const res = await request(app)
      .delete("/nurse/document")
      .send({ documentIndex: 0 });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockNurse.profile.document).toEqual(["doc2.pdf"]);
    expect(deleteFile).toHaveBeenCalledWith("doc1.pdf");
  });

  test("should return 400 if documentIndex missing", async () => {
    const res = await request(app)
      .delete("/nurse/document")
      .send({});

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Document index is required and must be a number");
  });

  test("should return 404 if nurse not found", async () => {
    jest.spyOn(NurseModel, "findById").mockResolvedValue(null);

    const res = await request(app)
      .delete("/nurse/document")
      .send({ documentIndex: 0 });

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe("Nurse not found");
  });

  test("should return 404 if no documents found", async () => {
    jest.spyOn(NurseModel, "findById").mockResolvedValue({
      profile: { document: [] }
    });

    const res = await request(app)
      .delete("/nurse/document")
      .send({ documentIndex: 0 });

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe("No documents found for this nurse");
  });

  test("should return 400 if index out of range", async () => {
    jest.spyOn(NurseModel, "findById").mockResolvedValue({
      profile: { document: ["doc1.pdf"] }
    });

    const res = await request(app)
      .delete("/nurse/document")
      .send({ documentIndex: 5 });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Invalid document index");
  });

  test("should return 500 on unexpected error", async () => {
    jest.spyOn(NurseModel, "findById").mockRejectedValue(new Error("DB crash"));

    const res = await request(app)
      .delete("/nurse/document")
      .send({ documentIndex: 0 });

    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe("Error deleting document");
  });
});
