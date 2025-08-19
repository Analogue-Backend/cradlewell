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
describe("Video Consultations API", () => {
  const mockUserId = "user123";

  beforeEach(() => {
    jest.clearAllMocks();
  });

app.get("/videoConsultations", videoController.getUserVideoConsultations);
describe("GET /videoConsultations", () => {

    test("should return 404 if no consultations found", async () => {
      VideoConsultation.find.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        sort: jest.fn().mockResolvedValue([])
      });

      const res = await request(app).get("/videoConsultations").set("userId", mockUserId);
      expect(res.statusCode).toBe(404);
      expect(res.body.message).toBe("No consultations found for this user");
    });

    test("should return consultations successfully", async () => {
      const mockData = [
        {
          doctorName: "Dr. Sravani",
          zoomLink: "https://zoom.us/123",
          date: "2025-08-18",
          time: "10:30"
        }
      ];
      VideoConsultation.find.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        sort: jest.fn().mockResolvedValue(mockData)
      });

      const res = await request(app)
        .get("/videoConsultations")
        .set("userId", mockUserId);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.consultations).toEqual(mockData);
    });

    test("should return 500 if server error occurs", async () => {
      VideoConsultation.find.mockImplementation(() => {
        throw new Error("Database error");
      });

      const res = await request(app)
        .get("/videoConsultations")
        .set("userId", mockUserId);

      expect(res.statusCode).toBe(500);
      expect(res.body.message).toBe("Server error");
    });
  });
});
