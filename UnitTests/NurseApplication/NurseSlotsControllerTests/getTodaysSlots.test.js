const request = require('supertest');
const moment = require('moment');
const { createTestApp } = require('../../setUpTestApp');
const nurseSlotsController= require('../../../NurseApplication/Controllers/nurseSlotsController');
const SlotAssignment = require('../../../Models/SlotAssignmentModel');
const UserSubscription = require('../../../Models/UserSubscriptionModel');
jest.mock('../../../Models/SlotAssignmentModel');
jest.mock('../../../Models/UserSubscriptionModel');


const app = createTestApp();
app.get('/nurse/getTodaysSlots', nurseSlotsController.getTodaysSlots);
describe('GET /nurse/getTodaysSlots', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test('should return today\'s slots for the nurse', async () => {
    const today = moment().startOf('day');

    SlotAssignment.find.mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue([
        {
          userId: {
            _id: 'user123',
            profile: {
              fullName: 'John Doe',
              address: '123 Main St'
            },
            phoneNumber: '1234567890'
          },
          packageName: 'Standard',
          dates: [
            {
              date: today.toDate(),
              timeSlot: '10:00 AM - 11:00 AM',
              _id: 'date123'
            }
          ]
        }
      ])
    });
    UserSubscription.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          {
            _id: 'sub123',
            userId: 'user123'
          }
        ])
      })
    });

    const response = await request(app).get('/nurse/getTodaysSlots');

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.todaySlots.length).toBe(1);
    expect(response.body.todaySlots[0]).toMatchObject({
      userName: 'John Doe',
      packageName: 'Standard',
      timeSlot: '10:00 AM - 11:00 AM',
      phoneNumber: '1234567890',
      subscriptionId: 'sub123'
    });
  
});
});
