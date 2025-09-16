const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const { getNurseLeavesHistory } = require("../../../NurseApplication/Controllers/nurseAttendanceController");
const Booking = require("../../../Models/Booking");

jest.mock("../../../Models/Booking");

const app = createTestApp();
app.get("/get-nurse-leaves", (req, res, next) => {
  req.nurseId = req.headers["x-nurse-id"];
  getNurseLeavesHistory(req, res, next);
});

const tempId="123";

describe("GET /get-nurse-leaves", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });
test("should return 200 with empty leaves if no bookings found", async () => {
  Booking.findOne.mockReturnValue({
    lean: jest.fn().mockResolvedValue(null),
  });

  const res = await request(app)
    .get("/get-nurse-leaves")
    .set("x-nurse-id", "nurse123");

  expect(res.status).toBe(200);
  expect(res.body).toEqual({
    success: true,
    leaves: [],
    count: 0,
  });
  expect(Booking.findOne).toHaveBeenCalledWith({ nurseId: "nurse123" });
});

test("should return 200 with empty leaves if bookings exist but none match leave types", async () => {
  Booking.findOne.mockReturnValue({
    lean: jest.fn().mockResolvedValue({
      nurseId: "nurse123",
      bookings: [{ status: "completed", date: "2025-09-12", timeSlot: "10-11 AM" }],
    }),
  });

  const res = await request(app)
    .get("/get-nurse-leaves")
    .set("x-nurse-id", "nurse123");

  expect(res.status).toBe(200);
  expect(res.body.success).toBe(true);
  expect(res.body.leaves).toEqual([]);
  expect(res.body.count).toBe(0);
});

test("should return 200 with mapped leaves if bookings contain sick-leave, casual-leave, paused", async () => {
  Booking.findOne.mockReturnValue({
    lean: jest.fn().mockResolvedValue({
      nurseId: "nurse123",
      bookings: [
        { status: "sick-leave", date: "2025-09-12", timeSlot: "9-10 AM" },
        { status: "casual-leave", date: "2025-09-13", timeSlot: "10-11 AM" },
        { status: "paused", date: "2025-09-14", timeSlot: "11-12 AM" },
      ],
    }),
  });

  const res = await request(app)
    .get("/get-nurse-leaves")
    .set("x-nurse-id", "nurse123");

  expect(res.status).toBe(200);
  expect(res.body.success).toBe(true);
  expect(res.body.count).toBe(3);

  const leaves = res.body.leaves;
  expect(leaves.map((l) => l.leaveType)).toEqual([
    "Sick Leave",
    "Casual Leave",
    "Paused",
  ]);
});

test("should return 500 on DB error", async () => {
  Booking.findOne.mockReturnValue({
    lean: jest.fn().mockRejectedValue(new Error("DB failure")),
  });

  const res = await request(app)
    .get("/get-nurse-leaves")
    .set("x-nurse-id", "nurse123");

  expect(res.status).toBe(500);
  expect(res.body.success).toBe(false);
  expect(res.body.message).toBe("Failed to fetch nurse leaves history");
  expect(res.body.error).toBe("DB failure");
});

});
