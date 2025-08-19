const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const controller = require("../../../UserApplication/Controllers/nurseController"); 

jest.mock("../../../Models/SlotAssignmentModel");

const app = createTestApp();
app.get("/checkin/:dateId", controller.getCheckInOtp);

describe("GET /checkin/:dateId", () => {
  const mockDateId = "date123";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if dateId is missing", async () => {
    const res = await request(app).get("/checkin/");
    expect(res.statusCode).toBe(404); 
  });

  test("should return 404 if slot not found", async () => {
    SlotAssignment.findOne.mockResolvedValue(null);

    const res = await request(app).get(`/checkin/${mockDateId}`);

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe("Slot with the specified date not found.");
  });

  test("should return 404 if date entry not found in slot", async () => {
    SlotAssignment.findOne.mockResolvedValue({
      dates: { id: jest.fn().mockReturnValue(null) }
    });

    const res = await request(app).get(`/checkin/${mockDateId}`);

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe("Date entry not found in slot.");
  });

  test("should return checkInOtp successfully", async () => {
    const mockOtp = "123456";
    const mockIdFunction = jest.fn().mockReturnValue({ checkInOtp: mockOtp });

    SlotAssignment.findOne.mockResolvedValue({
      dates: { id: mockIdFunction }
    });

    const res = await request(app).get(`/checkin/${mockDateId}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("Checkin OTP fetched successfully.");
    expect(res.body.checkInOtp).toBe(mockOtp);
    expect(mockIdFunction).toHaveBeenCalledWith(mockDateId);
  });

  test("should handle server errors", async () => {
    SlotAssignment.findOne.mockImplementation(() => {
      throw new Error("Database error");
    });

    const res = await request(app).get(`/checkin/${mockDateId}`);

    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe("Internal server error.");
  });
});
