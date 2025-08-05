const request = require('supertest');
const mongoose = require('mongoose');
const moment = require('moment');
const { createTestApp } = require('../../setUpTestApp');
const nurseSlotsController = require('../../../NurseApplication/Controllers/nurseSlotsController');
const SlotAssignment = require('../../../Models/SlotAssignmentModel');

jest.mock('../../../Models/SlotAssignmentModel');

const app = createTestApp();
app.get('/getUpcomingSlots', nurseSlotsController.getUpcomingSlots);

describe('GET /getUpcomingSlots', () => {
  const validNurseId = new mongoose.Types.ObjectId();

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should return upcoming slots for a nurse', async () => {
    const tomorrow = moment().add(1, 'day').startOf('day').toDate();

    const mockSlots = [
      {
        userId: {
          profile: {
            fullName: 'John Doe',
            address: '123 Main Street'
          },
          phoneNumber: '1234567890'
        },
        packageName: 'Premium Care',
        dates: [
          { date: tomorrow, timeSlot: '10:00 AM - 11:00 AM' }
        ]
      }
    ];

    SlotAssignment.find.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(mockSlots)
      })
    });

    const res = await request(app)
      .get('/getUpcomingSlots')
      .set('nurseid', validNurseId.toString());

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.count).toBe(1);
    expect(res.body.upcomingSlots[0]).toEqual({
      userName: 'John Doe',
      packageName: 'Premium Care',
      timeSlot: '10:00 AM - 11:00 AM',
      date: tomorrow.toISOString(),
      address: '123 Main Street',
      phoneNumber: '1234567890'
    });
  });

  it('should return empty upcomingSlots if no dates are in future', async () => {
    const yesterday = moment().subtract(1, 'day').toDate();

    const mockSlots = [
      {
        userId: {
          profile: {
            fullName: 'Jane Smith',
            address: '456 Elm St'
          },
          phoneNumber: '9876543210'
        },
        packageName: 'Basic Care',
        dates: [
          { date: yesterday, timeSlot: '09:00 AM - 10:00 AM' }
        ]
      }
    ];

    SlotAssignment.find.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(mockSlots)
      })
    });

    const res = await request(app)
      .get('/getUpcomingSlots')
      .set('nurseid', validNurseId.toString());

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.count).toBe(0);
    expect(res.body.upcomingSlots).toEqual([]);
  });

  it('should handle server errors gracefully', async () => {
    SlotAssignment.find.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        lean: jest.fn().mockRejectedValue(new Error('Database error'))
      })
    });

    const res = await request(app)
      .get('/getUpcomingSlots')
      .set('nurseid', validNurseId.toString());

    expect(res.statusCode).toBe(500);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Failed to fetch upcoming slots");
    expect(res.body.error).toBe("Database error");
  });
});
