const request = require('supertest');
const {createTestApp} = require('../../setUpTestApp')
const mongoose = require('mongoose');
const moment = require('moment');
const nurseSlotsController = require('../../../NurseApplication/Controllers/nurseSlotsController')

jest.mock('../../../Models/SlotAssignmentModel');
const SlotAssignment = require('../../../Models/SlotAssignmentModel');

const app = createTestApp();
app.use((req, res, next) => {
  req.nurseId = 'mockNurseId';
  next();
});

app.get('/getTomorrowSlots', nurseSlotsController.getTomorrowSlots);

describe('GET /getTomorrowSlots', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test('should return tomorrow slots correctly', async () => {
    const tomorrow = moment().add(1, 'day').startOf('day').toISOString();

    SlotAssignment.find.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          {
            userId: {
              profile: {
                fullName: 'Test User',
                address: '123 Street',
              },
              phoneNumber: '9876543210',
            },
            packageName: 'Gold Package',
            dates: [
              {
                date: tomorrow,
                timeSlot: '10:00 AM - 11:00 AM',
              },
            ],
          },
        ]),
      }),
    });

    const res = await request(app).get('/getTomorrowSlots');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.count).toBe(1);
    expect(res.body.tomorrowSlots[0]).toEqual({
      userName: 'Test User',
      packageName: 'Gold Package',
      timeSlot: '10:00 AM - 11:00 AM',
      date: tomorrow,
      address: '123 Street',
      phoneNumber: '9876543210',
    });
  });

  test('should return empty array if no matching slots', async () => {
    SlotAssignment.find.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([]),
      }),
    });

    const res = await request(app).get('/getTomorrowSlots');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.count).toBe(0);
    expect(res.body.tomorrowSlots).toEqual([]);
  });

  test('should handle errors gracefully', async () => {
    SlotAssignment.find.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        lean: jest.fn().mockRejectedValue(new Error('DB Error')),
      }),
    });

    const res = await request(app).get('/getTomorrowSlots');

    expect(res.statusCode).toBe(500);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Something went wrong");
    expect(res.body.error).toBe("DB Error");
  });
});
