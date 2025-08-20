const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const attendanceController = require("../../../NurseApplication/Controllers/nurseAttendanceController");

jest.mock("../../../Models/SlotAssignmentModel");

const app = createTestApp();
app.use((req, res, next) => {
  req.nurseId = req.header("nurseId"); 
  next();
});


app.get("/attendance", attendanceController.getAttendance);

describe("Attendance API", () => {
  const mockNurseId = "nurse123";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("GET /attendance", () => {
    test("should return 200 with attendance records", async () => {
      const mockSlots = [
        {
          packageName: "Care Package A",
          userId: {
            profile: { fullName: "John Doe" },
            phoneNumber: "1234567890",
          },
          dates: [
            {
              _id: "date1",
              date: new Date("2025-08-15T10:00:00Z"), 
              primaryNurse: mockNurseId,
              checkInTime: "09:00 AM",
              checkOutTime: "11:30 AM",
              timeSlot: "Morning",
              isCheckInCompleted: true,
              isCheckoutCompleted: true,
              isEarlyCheckIn: false,
              isLateCheckIn: false,
              isEarlyCheckOut: false,
              isLateCheckOut: false,
            },
          ],
        },
      ];

      SlotAssignment.find.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(mockSlots),
      });

      const res = await request(app)
        .get("/attendance")
        .set("nurseId", mockNurseId);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.previousSlots.length).toBeGreaterThan(0);
      expect(res.body.previousSlots[0]).toMatchObject({
        userName: "John Doe",
        packageName: "Care Package A",
        checkInTime: "09:00 AM",
        checkOutTime: "11:30 AM",
        timeServed: "2h 30min",
      });
    });

    test("should return 200 with empty previousSlots when no slots found", async () => {
      SlotAssignment.find.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([]),
      });

      const res = await request(app)
        .get("/attendance")
        .set("nurseId", mockNurseId);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.previousSlots).toEqual([]);
      expect(res.body.count).toBe(0);
    });

    test("should return 500 if server error occurs", async () => {
      SlotAssignment.find.mockImplementation(() => {
        throw new Error("Database error");
      });

      const res = await request(app)
        .get("/attendance")
        .set("nurseId", mockNurseId);

      expect(res.statusCode).toBe(500);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe("Failed to fetch previous slots");
    });
  });
});
