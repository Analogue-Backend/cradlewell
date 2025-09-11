const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const VideoConsultation = require("../../../Models/ConsultationSlot");
const VideoConsultationSlots = require("../../../UserApplication/Controllers/videoConsultationTimeSlots");

jest.mock("../../../Models/ConsultationSlot");

const app = createTestApp();
app.use((req, res, next) => {
  if (req.headers["x-user-id"]) {
    req.userId = req.headers["x-user-id"];
  }
  next();
});

app.get(
  "/video-consultation-slots",
  VideoConsultationSlots.getVideoConsultationSlots
);

describe("GET /video-consultation-slots", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return all slots sorted by date", async () => {
    const mockSlots = [
      { _id: "1", date: new Date("2003-05-25") },
      { _id: "2", date: new Date("2002-08-06") },
    ];

    VideoConsultation.find.mockReturnValue({
      sort: jest.fn().mockResolvedValue(mockSlots),
    });

    const res = await request(app).get("/video-consultation-slots");

    expect(VideoConsultation.find).toHaveBeenCalledWith({});
    expect(res.status).toBe(200);
    expect(res.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ _id: "1" }),
        expect.objectContaining({ _id: "2" }),
      ])
    );
  });

  test("should return slots filtered by date", async () => {
    const mockDate = "2025-09-11";
    const queryDate = new Date(mockDate);
    queryDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(queryDate);
    nextDay.setDate(queryDate.getDate() + 1);

    const mockSlots = [{ _id: "3", date: new Date("2025-09-11") }];

    const sortMock = jest.fn().mockResolvedValue(mockSlots);
    VideoConsultation.find.mockReturnValue({ sort: sortMock });

    const res = await request(app).get(
      `/video-consultation-slots?date=${mockDate}`
    );

    expect(VideoConsultation.find).toHaveBeenCalledWith({
      date: { $gte: queryDate, $lt: nextDay },
    });
    expect(sortMock).toHaveBeenCalledWith({ date: 1 });
    expect(res.status).toBe(200);
    expect(res.body[0]._id).toBe("3");
  });

  test("should return empty array if no slots found", async () => {
    const sortMock = jest.fn().mockResolvedValue([]);
    VideoConsultation.find.mockReturnValue({ sort: sortMock });

    const res = await request(app).get("/video-consultation-slots");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test("should return 500 if something goes wrong", async () => {
    VideoConsultation.find.mockImplementation(() => {
      throw new Error("DB failure");
    });

    const res = await request(app).get("/video-consultation-slots");

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Failed to fetch consultation slots");
  });
});
