const request = require('supertest');
const { createTestApp} = require('../../../NurseApplication/Controllers/nurseSlotsController')
const moment = require('moment');
const nurseSlotsController = require('../../../NurseApplication/Controllers/nurseSlotsController');
const SlotAssignment = require('../../../Models/SlotAssignmentModel');
const UserSubscription = require('../../../Models/UserSubscriptionModel');

jest.mock('../../../Models/SlotAssignmentModel');
jest.mock('../../../Models/UserSubscriptionModel');

const app = createTestApp();
app.get('/getTodaysSlots', nurseSlotsController.getTodaysSlots)
app.use((req, res, next) => {
    req.nurseId = mockNurseId;
    next();
});


describe('GET /getTodaysSlots - getTodaysSlots', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should return today’s slots with subscription info', async () => {
    const today = moment().startOf('day').toISOString();

    SlotAssignment.find.mockResolvedValue([
      {
        primaryNurse: 'mockNurseId123',
        userId: {
          _id: 'user123',
          profile: {
            fullName: 'John Doe',
            address: 'Hyderabad'
          },
          phoneNumber: '9876543210'
        },
        packageName: 'Basic Care',
        dates: [
          {
            date: today,
            timeSlot: '7:00 AM - 9:00 AM'
          },
          {
            date: moment().add(1, 'day').toISOString(),
            timeSlot: '9:00 AM - 11:00 AM'
          }
        ]
      }
    ]);

    UserSubscription.find.mockResolvedValue([
      {
        _id: 'sub123',
        userId: 'user123',
        paymentStatus: 'paid'
      }
    ]);

    const res = await request(app).get('/getTodaysSlots');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.count).toBe(1);
    expect(res.body.todaySlots[0]).toMatchObject({
      userName: 'John Doe',
      packageName: 'Basic Care',
      timeSlot: '7:00 AM - 9:00 AM',
      address: 'Hyderabad',
      phoneNumber: '9876543210',
      subscriptionId: 'sub123'
    });
  });

  it('should return empty list when no slots found', async () => {
    SlotAssignment.find.mockResolvedValue([]);
    UserSubscription.find.mockResolvedValue([]);

    const res = await request(app).get('/getTodaysSlots');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.count).toBe(0);
    expect(res.body.todaySlots).toEqual([]);
  });

  it('should return 500 if error occurs', async () => {
    SlotAssignment.find.mockRejectedValue(new Error('DB error'));

    const res = await request(app).get('/getTodaysSlots');

    expect(res.statusCode).toBe(500);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Failed to fetch today\'s slots');
    expect(res.body.error).toBe('DB error');
  });
});
