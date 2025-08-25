const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const reminderController = require("../../../NurseApplication/Controllers/nurseAttendanceController");

jest.mock("../../../Models/SlotAssignmentModel");

const app = createTestApp();
app.use((req, res, next) => {
  req.nurseId = req.header("nurseId"); 
  next();
});


app.get("/reminders/tomorrow", reminderController.getNurseTomorrowReminders);

describe("Nurse Tomorrow Reminders API", () => {
  const mockNurseId = "nurse123";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("GET /reminders/tomorrow", () => {
    test("should return reminders successfully when slots exist", async () => {
      const startOfTomorrow = new Date("2025-08-20T00:00:00Z");
      const endOfTomorrow = new Date("2025-08-20T23:59:59Z");

      const mockSlots = [
        {
          userId: {
            profile: { fullName: "John Doe" },
            phoneNumber: "1234567890",
          },
          dates: [
            {
              date: new Date("2025-08-20T10:00:00Z"),
              primaryNurse: mockNurseId,
              timeSlot: "10:00 AM - 11:00 AM",
            },
          ],
        },
      ];

      SlotAssignment.find.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(mockSlots),
      });

      const res = await request(app)
        .get("/reminders/tomorrow")
        .set("nurseId", mockNurseId);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.count).toBe(1);
      expect(res.body.reminders[0].message).toContain("John Doe Appointment tomorrow at 10:00 AM - 11:00 AM");
    });

    test("should return empty reminders when no slots exist", async () => {
      SlotAssignment.find.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([]),
      });

      const res = await request(app)
        .get("/reminders/tomorrow")
        .set("nurseId", mockNurseId);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.reminders).toEqual([]);
      expect(res.body.count).toBe(0);
    });

    test("should return 500 if server error occurs", async () => {
      SlotAssignment.find.mockImplementation(() => {
        throw new Error("Database error");
      });

      const res = await request(app)
        .get("/reminders/tomorrow")
        .set("nurseId", mockNurseId);

      expect(res.statusCode).toBe(500);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe("Something went wrong");
    });
  });
});
