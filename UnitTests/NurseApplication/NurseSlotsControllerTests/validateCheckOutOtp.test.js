const request = require('supertest');
const mongoose = require('mongoose');
const { createTestApp } = require('../../setUpTestApp');
const SlotAssignment = require('../../../Models/SlotAssignmentModel');
const nurseSlotsController = require('../../../NurseApplication/Controllers/nurseSlotsController');

jest.mock('../../../Models/SlotAssignmentModel');

const app = createTestApp();
app.post('/validateCheckOutOtp', nurseSlotsController.validateCheckoutOtp);
const validPayload = {
  subscriptionId: "sub123",
  dateId: "date456",
  otp: "123456"
};


describe('POST /validateCheckOutOtp', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if subscriptionId, dateId, or otp is missing", async () => {
    const res = await request(app).post("/validateCheckoutOtp").send({
      subscriptionId: "sub123",
    });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Missing parameters.");
  });
  test("should return 404 if slot not found", async () => {
    SlotAssignment.findOne.mockResolvedValue(null);

    const res = await request(app).post("/validateCheckoutOtp").send(validPayload);
    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Slot not found.");
  });
  test("should return 404 if date entry not found", async () => {
    const mockSlot = {
      dates: { id: jest.fn().mockReturnValue(null) }
    };
    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app).post("/validateCheckoutOtp").send(validPayload);
    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Date entry not found.");
  });
  test("should return 409 if already checked out", async () => {
    const mockDate = {
      isCheckoutCompleted: true
    };
    const mockSlot = {
      dates: { id: jest.fn().mockReturnValue(mockDate) }
    };
    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app).post("/validateCheckoutOtp").send(validPayload);
    expect(res.status).toBe(409);
    expect(res.body.message).toBe("Already checked out.");
  });
  test("should return 401 if OTP is invalid", async () => {
    const mockDate = {
      isCheckoutCompleted: false,
      checkOutOtp: "111111"
    };
    const mockSlot = {
      dates: { id: jest.fn().mockReturnValue(mockDate) }
    };
    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app).post("/validateCheckoutOtp").send({
      ...validPayload,
      otp: "000000"
    });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid OTP.");
  });
  test("should return 403 if early checkout and no earlyReason provided", async () => {

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const mockDate = {
      isCheckoutCompleted: false,
      checkOutOtp: "123456",
      timeSlot: "10:00AM - 6:00PM",
      date: today.toISOString()
    };
    const mockSlot = {
      dates: { id: jest.fn().mockReturnValue(mockDate) }
    };
    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app).post("/validateCheckoutOtp").send(validPayload);

    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Early checkout detected. Please provide a earlyReason.");
    expect(res.body.earlyCheckOut).toBe(true);
  });

  test("should return 403 if late checkout and no lateReason provided", async () => {
    const now = new Date();

    // Slot ends 20 minutes before now (simulate late checkout)
    const slotEnd = new Date(now.getTime() - 20 * 60000); // 20 mins ago
    const slotStart = new Date(slotEnd.getTime() - 60 * 60000); // 1-hour slot

    const formatTime = (date) =>
      date.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }).replace(/\s/g, ''); // removes space for consistent time format

    const slotStartStr = formatTime(slotStart); // e.g., "10:00AM"
    const slotEndStr = formatTime(slotEnd);     // e.g., "11:00AM"

    const mockDate = {
      isCheckoutCompleted: false,
      checkOutOtp: "123456",
      timeSlot: `${slotStartStr} - ${slotEndStr}`, // set end time to 20 mins before now
      date: slotStart.toISOString() // base date
    };

    const mockSlot = {
      dates: { id: jest.fn().mockReturnValue(mockDate) },
      save: jest.fn(),
    };

    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app).post("/validateCheckoutOtp").send({
      ...validPayload,
      otp: "123456"
      // no lateReason passed → should trigger 403
    });

    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Late checkout detected. Please provide a lateReason.");
    expect(res.body.lateCheckOut).toBe(true);
  });

  test("should complete checkout successfully", async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const mockDate = {
      isCheckoutCompleted: false,
      checkOutOtp: "123456",
      timeSlot: "10:00AM - 12:00PM",
      date: today.toISOString()
    };

    const mockNow = new Date(today);
    mockNow.setHours(12, 5, 0, 0);
    jest.spyOn(global, "Date").mockImplementation(() => mockNow);

    const mockSlot = {
      dates: { id: jest.fn().mockReturnValue(mockDate) },
      save: jest.fn().mockResolvedValue()
    };

    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app).post("/validateCheckoutOtp").send(validPayload);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Checkout successful.");
    expect(res.body.earlyCheckOut).toBe(false);
    expect(res.body.lateCheckOut).toBe(false);
  });
});

