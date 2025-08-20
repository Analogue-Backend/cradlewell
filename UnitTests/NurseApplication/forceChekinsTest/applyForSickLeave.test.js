const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const Nurse = require('../../../Models/NurseModel')
const nurseSlotController = require("../../../NurseApplication/Controllers/leaveRequestController"); 

jest.mock("../../../Models/SlotAssignmentModel");
jest.mock("../../../Models/NurseModel")

const app = createTestApp();
app.post("/applySickLeave", nurseSlotController.applySickLeave);

describe("POST /applySickLeave", () => {
  const validPayload = {
    subscriptionId: "sub123",
    dateId: "date123"
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if required fields are missing", async () => {
    const res = await request(app).post("/applySickLeave").send({});
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Missing required fields.");
  });

  test("should return 404 if slot is not found", async () => {
    SlotAssignment.findOne.mockResolvedValue(null);

    const res = await request(app).post("/applySickLeave").send(validPayload);
    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Slot not found.");
  });

  test("should return 404 if date not found in slot", async () => {
    const mockSlot = {
      dates: { id: jest.fn().mockReturnValue(null) },
    };

    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app).post("/applySickLeave").send(validPayload);
    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Date not found.");
  });

  test("should return 400 if already checked in or checked out", async () => {
    const mockDate = { isCheckInCompleted: true };
    const mockSlot = {
      dates: { id: jest.fn().mockReturnValue(mockDate) },
    };

    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app).post("/applySickLeave").send(validPayload);
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Sick leave cannot be applied after check-in or check-out is completed.");
  });

  test("should return 400 if sick leave applied less than 2 hours before start", async () => {
    const now = new Date();
    const mockDate = {
      isCheckInCompleted: false,
      isCheckoutCompleted: false,
      timeSlot: `${now.getHours() + 1}:00AM`,
      date: now.toISOString(),
    };
    const mockSlot = {
      dates: { id: jest.fn().mockReturnValue(mockDate) },
    };

    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app).post("/applySickLeave").send(validPayload);
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Sick leave can only be applied at least 2 hours before the slot starts.");
  });

 test("should return 400 if no backup nurse is available", async () => {
  const now = new Date();
  const slotStartTime = new Date(now.getTime() + 3 * 60 * 60 * 1000); 
  const hours = slotStartTime.getHours();
  const minutes = slotStartTime.getMinutes();
  const ampm = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  const formattedTime = `${hour12}:${minutes.toString().padStart(2, "0")}${ampm}`;

  const mockDate = {
    isCheckInCompleted: false,
    isCheckoutCompleted: false,
    timeSlot: `${formattedTime} - 01:00PM`,
    date: slotStartTime.toISOString(),
    backupNurse: null,
    backupNurseName: null,
  };

  const mockSlot = {
    dates: { id: jest.fn().mockReturnValue(mockDate) },
    save: jest.fn().mockResolvedValue(true),
  };
  
Nurse.findOne.mockResolvedValue(null);
  SlotAssignment.findOne.mockResolvedValue(mockSlot);

  const res = await request(app).post("/applySickLeave").send(validPayload);
  expect(res.status).toBe(400);
  expect(res.body.message).toBe("No backup nurse available to assign for this slot.");
});

  test("should apply sick leave and assign backup nurse", async () => {
  const now = new Date();
  const slotStartTime = new Date(now.getTime() + 3 * 60 * 60 * 1000); // 3 hrs ahead
  const hours = slotStartTime.getHours();
  const minutes = slotStartTime.getMinutes();
  const ampm = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  const formattedTime = `${hour12}:${minutes.toString().padStart(2, "0")}${ampm}`;

  const mockDate = {
    isCheckInCompleted: false,
    isCheckoutCompleted: false,
    timeSlot: `${formattedTime} - 01:00PM`, // fake range
    date: slotStartTime.toISOString(),
    backupNurse: "backup123",
    backupNurseName: "Backup Nurse",
  };

  const mockSlot = {
    dates: {
      id: jest.fn().mockReturnValue(mockDate),
    },
    save: jest.fn().mockResolvedValue(),
  };

  SlotAssignment.findOne.mockResolvedValue(mockSlot);

  const res = await request(app).post("/applySickLeave").send(validPayload);

  expect(res.status).toBe(200);
  expect(res.body.message).toBe("Sick leave applied successfully.");
  expect(mockDate.isNurseLeave).toBe(true);
  expect(mockDate.primaryNurse).toBe("backup123");
  expect(mockDate.primaryNurseName).toBe("Backup Nurse");
  expect(mockDate.backupNurse).toBeNull();
  expect(mockSlot.save).toHaveBeenCalled();
});

  test("should return 500 on server error", async () => {
    SlotAssignment.findOne.mockRejectedValue(new Error("Database error"));

    const res = await request(app).post("/applySickLeave").send(validPayload);
    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Internal server error");
  });
});
