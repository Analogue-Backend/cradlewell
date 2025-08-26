
const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const nurseLeaveController = require("../../../NurseApplication/Controllers/leaveRequestController");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const LeaveRequest = require("../../../Models/leaveRequest");

jest.mock("../../../Models/SlotAssignmentModel");
jest.mock("../../../Models/leaveRequest");

const app = createTestApp();
app.post("/applyCasualLeave", nurseLeaveController.applyCasualLeave);

describe("POST /applyCasualLeave", () => {
  const mockSubscriptionId = "sub123";
  const mockDateId = "date123";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if required fields are missing", async () => {
    const res = await request(app)
      .post("/applyCasualLeave")
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Slot not found");
  });

  test("should return 404 if slot not found", async () => {
    SlotAssignment.findOne.mockResolvedValue(null);

    const res = await request(app)
      .post("/applyCasualLeave")
      .send({ subscriptionId: mockSubscriptionId, dateId: mockDateId, reason: "Personal" });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Slot not found.");
  });

  test("should return 404 if date entry not found", async () => {
    const mockSlot = { dates: { id: jest.fn().mockReturnValue(null) } };
    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app)
      .post("/applyCasualLeave")
      .send({ subscriptionId: mockSubscriptionId, dateId: mockDateId, reason: "Personal" });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Date not found");
  });

  test("should return 400 if no backup nurse is available", async () => {
    const mockSlot = {
      _id: "slot123",
      userId: "user123",
      fullName: "Sravani",
      dates: {
        id: jest.fn().mockReturnValue({ primaryNurse: "nurse123", timeSlot: "9AM-5PM", backupNurse: null })
      },
      save: jest.fn()
    };
    SlotAssignment.findOne.mockResolvedValue(mockSlot);
    LeaveRequest.prototype.save = jest.fn().mockResolvedValue(true);

    const res = await request(app)
      .post("/applyCasualLeave")
      .send({ subscriptionId: mockSubscriptionId, dateId: mockDateId, reason: "Personal" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("No backup nurse available to assign for this slot.");
  });

  test("should apply casual leave successfully if backup nurse exists", async () => {
    const mockDateEntry = {
      primaryNurse: "nurse123",
      primaryNurseName: "Nurse A",
      backupNurse: "nurse456",
      backupNurseName: "Nurse B",
      timeSlot: "9AM-5PM",
      date: "2025-08-22"
    };

    const mockSlot = {
      _id: "slot123",
      userId: "user123",
      fullName: "Sravani",
      dates: {
        id: jest.fn().mockReturnValue(mockDateEntry)
      },
      save: jest.fn()
    };

    SlotAssignment.findOne.mockResolvedValue(mockSlot);
    LeaveRequest.prototype.save = jest.fn().mockResolvedValue(true);

    const res = await request(app)
      .post("/applyCasualLeave")
      .send({ subscriptionId: mockSubscriptionId, dateId: mockDateId, reason: "Personal" });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Casual leave applied successfully");
    expect(mockSlot.save).toHaveBeenCalled();
    expect(LeaveRequest.prototype.save).toHaveBeenCalled();
  });

  test("should return 500 if an error occurs", async () => {
    SlotAssignment.findOne.mockRejectedValue(new Error("DB error"));

    const res = await request(app)
      .post("/applyCasualLeave")
      .send({ subscriptionId: mockSubscriptionId, dateId: mockDateId, reason: "Personal" });

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Internal server error");
  });
});
