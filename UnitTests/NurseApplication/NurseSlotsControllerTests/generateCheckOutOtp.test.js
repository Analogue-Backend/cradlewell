const request = require('supertest');
const { createTestApp } = require('../../setUpTestApp');
const nurseSlotController = require('../../../NurseApplication/Controllers/nurseSlotsController');
const SlotAssignment = require('../../../Models/SlotAssignmentModel');
const { generateOtp } = require('../../../middlewares/handlers'); 
jest.mock('../../../Models/SlotAssignmentModel');
jest.mock('../../../middlewares/handlers');

const app = createTestApp();
app.post('/generateCheckoutOtp', nurseSlotController.generateCheckoutOtp);

describe('POST /generateCheckoutOtp', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should return 400 if dateId is missing', async () => {
    const response = await request(app).post('/generateCheckoutOtp').send({});
    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Missing dateId.');
  });

  it('should return 404 if no slot is found with the dateId', async () => {
    SlotAssignment.findOne.mockResolvedValue(null);

    const response = await request(app)
      .post('/generateCheckoutOtp')
      .send({ dateId: '123' });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Slot or date entry not found.');
  });

  it('should return 404 if date entry not found in slot', async () => {
    const mockSlot = {
      dates: {
        id: jest.fn().mockReturnValue(null),
      },
    };

    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const response = await request(app)
      .post('/generateCheckoutOtp')
      .send({ dateId: '123' });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Date entry not found in slot.');
  });

  it('should generate OTP and update slot', async () => {
    const mockDateEntry = {};
    const mockOtp = '654321';
    generateOtp.mockReturnValue(mockOtp);

    const mockSlot = {
      dates: {
        id: jest.fn().mockReturnValue(mockDateEntry),
      },
      save: jest.fn().mockResolvedValue(),
    };

    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const response = await request(app)
      .post('/generateCheckoutOtp')
      .send({ dateId: 'validDateId' });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Checkout OTP generated.');
    expect(response.body.otp).toBe(mockOtp);
    expect(mockDateEntry.checkOutOtp).toBe(mockOtp);
    expect(mockSlot.save).toHaveBeenCalled();
  });

  it('should handle internal server error', async () => {
    SlotAssignment.findOne.mockRejectedValue(new Error('DB error'));

    const response = await request(app)
      .post('/generateCheckoutOtp')
      .send({ dateId: 'any' });

    expect(response.status).toBe(500);
    expect(response.body.message).toBe('Internal server error.');
  });
});
