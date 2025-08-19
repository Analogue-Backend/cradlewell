const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const VideoConsultation = require("../../../Models/videoConsultations");
const videoController = require("../../../UserApplication/Controllers/videoConsultations");

jest.mock("../../../Models/videoConsultations");

const app = createTestApp();
app.use((req, res, next) => {
  req.userId = req.header("userId"); 
  next();
});
app.post("/videoConsultations", videoController.makeVideoConsultation);


describe("Video Consultations API", () => {
  const mockUserId = "user123";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("POST /videoConsultations", () => {
    const validBody = {
      subscriptionId: "sub123",
      babyId: "baby123",
      date: "2025-08-18",
      time: "10:30"
    };

    test("should return 400 if required fields are missing", async () => {
      const res = await request(app)
        .post("/videoConsultations")
        .set("userId", mockUserId)
        .send({ subscriptionId: "sub123" }); // missing babyId, date, time

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe("All fields are required");
    });

    test("should create a new video consultation successfully", async () => {
      VideoConsultation.prototype.save = jest.fn().mockResolvedValue(validBody);

      const res = await request(app)
        .post("/videoConsultations")
        .set("userId", mockUserId)
        .send(validBody);

      expect(res.statusCode).toBe(201);
      expect(res.body.message).toBe("Video consultation requested successfully");
      expect(VideoConsultation.prototype.save).toHaveBeenCalled();
    });

    test("should return 500 if server error occurs", async () => {
      VideoConsultation.prototype.save = jest.fn().mockImplementation(() => {
        throw new Error("Database error");
      });

      const res = await request(app)
        .post("/videoConsultations")
        .set("userId", mockUserId)
        .send(validBody);

      expect(res.statusCode).toBe(500);
      expect(res.body.message).toBe("Server error");
    });
  });
});