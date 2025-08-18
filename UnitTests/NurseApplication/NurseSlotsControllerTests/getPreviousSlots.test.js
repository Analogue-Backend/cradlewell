const request = require('supertest');
const { createTestApp } = require('../../setUpTestApp'); 
const SlotAssignment = require('../../../Models/SlotAssignmentModel'); 
const nurseController = require('../../../NurseApplication/Controllers/nurseSlotsController'); 

jest.mock('../../../Models/SlotAssignmentModel', () => ({
  find: jest.fn()
}));

const app = createTestApp();
app.get('/nurse/previousSlots', (req, res, next) => {
  req.nurseId = 'nurse123'; // mock nurseId
  next();
}, nurseController.getPreviousSlots);

describe('GET /nurse/previousSlots', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should return previous slots if found', async () => {
    const mockData = [
      {
        userId: {
          profile: {
            fullName: 'Sravani',
            address: 'Hyderabad',
          },
          phoneNumber: '1234567890',
        },
        packageName: 'Care Package A',
        dates: [
          {
            _id: 'date1',
            date: '2024-08-01T10:00:00.000Z', // past date
            timeSlot: '10:00 AM - 11:00 AM',
              primaryNurse: 'nurse123'
          }
        ]
      }
    ];

    SlotAssignment.find.mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue(mockData),
    });

    const res = await request(app).get('/nurse/previousSlots');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.previousSlots.length).toBeGreaterThan(0);
    expect(res.body.previousSlots[0].userName).toBe('Sravani');
  });

  it('should return empty array if no previous slots found', async () => {
    SlotAssignment.find.mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue([]),
    });

    const res = await request(app).get('/nurse/previousSlots');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.previousSlots).toEqual([]);
    expect(res.body.count).toBe(0);
  });

  it('should return 500 on server error', async () => {
    SlotAssignment.find.mockImplementation(() => {
      throw new Error('DB error');
    });

    const res = await request(app).get('/nurse/previousSlots');

    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Failed to fetch previous slots');
  });
});
