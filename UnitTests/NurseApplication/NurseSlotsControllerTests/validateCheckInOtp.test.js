const request = require('supertest');
const mongoose = require('mongoose');
const { createTestApp } = require('../../setUpTestApp');
const SlotAssignment = require('../../../Models/SlotAssignmentModel');
const nurseSlotsController = require('../../../NurseApplication/Controllers/nurseSlotsController'); 

jest.mock('../../../Models/SlotAssignmentModel');

const app = createTestApp();
app.post('/validateCheckInOtp', nurseSlotsController.validateCheckInOtp);

describe('POST /validateCheckInOtp', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test('should return 400 if required fields are missing', async () => {
    const res = await request(app)
      .post('/validateCheckInOtp')
      .send({});
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Missing parameters.");
  });

  test('should return 404 if no slot found', async () => {
    SlotAssignment.findOne.mockResolvedValue(null);

    const res = await request(app)
      .post('/validateCheckInOtp')
      .send({ subscriptionId: '123', dateId: '456', otp: '7890' });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Slot not found.");
  });

  test('should return 404 if dateId not found', async () => {
    const mockSlot = {
      dates: {
        id: jest.fn().mockReturnValue(null),
      },
    };
    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app)
      .post('/validateCheckInOtp')
      .send({ subscriptionId: 'sub1', dateId: 'invalidDate', otp: '1234' });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Date entry not found.");
  });

  test('should return 409 if already checked in', async () => {
    const dateEntry = {
      isCheckInCompleted: true,
    };
    const mockSlot = {
      dates: {
        id: jest.fn().mockReturnValue(dateEntry),
      },
    };
    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app)
      .post('/validateCheckInOtp')
      .send({ subscriptionId: 'sub1', dateId: 'date1', otp: '1234' });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe("Already checked in.");
  });

//   test('should return 403 for early check-in without reason', async () => {
//     const now = new Date();
//     const slotStart = new Date(now.getTime() + 15 * 60000); 

//     const dateEntry = {
//       isCheckInCompleted: false,
//       timeSlot: "12:00 AM - 01:00 AM",
//       date: slotStart.toISOString(),
//       checkInOtp: '1234'
//     };

//     const mockSlot = {
//       dates: {
//         id: jest.fn().mockReturnValue(dateEntry),
//       },
//       save: jest.fn()
//     };

//     SlotAssignment.findOne.mockResolvedValue(mockSlot);

//     const res = await request(app)
//       .post('/validateCheckInOtp')
//       .send({ subscriptionId: 'sub1', dateId: 'date1', otp: '1234' });

//     expect(res.status).toBe(403);
//     expect(res.body.message).toBe("Early check-in detected. Please provide a reason.");
//     expect(res.body.earlyCheckIn).toBe(true);
//   });

test('should return 403 for early check-in without reason', async () => {
  const now = new Date();
  const futureTime = new Date(now.getTime() + 15 * 60000); 

  const slotDate = futureTime.toISOString().split('T')[0]; 
  const slotStartStr = futureTime.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const dateEntry = {
    isCheckInCompleted: false,
    timeSlot: `${slotStartStr} - 11:59 PM`,
    date: slotDate,
    checkInOtp: '1234',
  };

  const mockSlot = {
    dates: {
      id: jest.fn().mockReturnValue(dateEntry),
    },
    save: jest.fn()
  };

  SlotAssignment.findOne.mockResolvedValue(mockSlot);

  const res = await request(app)
    .post('/validateCheckInOtp')
    .send({ subscriptionId: 'sub1', dateId: 'date1', otp: '1234' });

  expect(res.status).toBe(403);
  expect(res.body.message).toBe("Early check-in detected. Please provide a reason.");
  expect(res.body.earlyCheckIn).toBe(true);
});


  test('should return 403 for late check-in without reason', async () => {
    const now = new Date();
    const slotStart = new Date(now.getTime() - 20 * 60000); // 20 min ago

    const dateEntry = {
      isCheckInCompleted: false,
      timeSlot: "12:00 AM - 01:00 AM",
      date: slotStart.toISOString(),
      checkInOtp: '1234'
    };

    const mockSlot = {
      dates: {
        id: jest.fn().mockReturnValue(dateEntry),
      },
      save: jest.fn()
    };

    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app)
      .post('/validateCheckInOtp')
      .send({ subscriptionId: 'sub1', dateId: 'date1', otp: '1234' });

    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Late check-in detected. Please provide a reason.");
    expect(res.body.lateCheckIn).toBe(true);
  });

  test('should return 401 if OTP is invalid', async () => {
  const now = new Date();
  
  // Mock time to be in check-in window (adjusted for test logic)
  const slotStartTime = new Date(now.getTime() - 10 * 60 * 1000); // 10 mins ago
  const slotEndTime = new Date(now.getTime() + 50 * 60 * 1000);   // 50 mins later
  const timeSlot = `${slotStartTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${slotEndTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

  const dateEntry = {
    isCheckInCompleted: false,
    timeSlot: timeSlot,
    date: now.toISOString(),
    checkInOtp: '9999' // actual OTP
  };

  const mockSlot = {
    dates: {
      id: jest.fn().mockReturnValue(dateEntry),
    },
    save: jest.fn()
  };

  SlotAssignment.findOne.mockResolvedValue(mockSlot);

  const res = await request(app)
    .post('/validateCheckInOtp')
    .send({ subscriptionId: 'sub1', dateId: 'date1', otp: 'wrongOtp' }); // incorrect OTP

  expect(res.status).toBe(401);
  expect(res.body.message).toBe("Invalid OTP.");
});


 test('should return 200 on successful check-in', async () => {
  const now = new Date();

  const slotDate = now.toISOString().split('T')[0];
  const slotStartStr = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const dateEntry = {
    isCheckInCompleted: false,
    timeSlot: `${slotStartStr} - 11:59 PM`,
    date: slotDate,
    checkInOtp: '1234',
    checkInTime: null,
    isEarlyCheckIn: false,
    isLateCheckIn: false,
  };

  const mockSlot = {
    dates: {
      id: jest.fn().mockReturnValue(dateEntry),
    },
    save: jest.fn()
  };

  SlotAssignment.findOne.mockResolvedValue(mockSlot);

  const res = await request(app)
    .post('/validateCheckInOtp')
    .send({ subscriptionId: 'sub1', dateId: 'date1', otp: '1234' });

  expect(res.status).toBe(200);
  expect(res.body.message).toBe("Check-in successful.");
  expect(res.body.checkInTime).toBeDefined();
  expect(res.body.earlyCheckIn).toBe(false);
  expect(res.body.lateCheckIn).toBe(false);
});
});
