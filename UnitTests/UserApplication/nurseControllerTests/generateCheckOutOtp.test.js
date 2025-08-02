const request = require('supertest');
const mongoose = require('mongoose');
const {createTestApp} = require('../../setUpTestApp')
const SlotAssignment = require('../../../Models/SlotAssignmentModel'); 
const {generateOtp} = require('../../../middlewares/handlers')
const nurseController = require('../../../UserApplication/Controllers/nurseController')

jest.mock('../../../Models/SlotAssignmentModel'); 
jest.mock('../../../middlewares/handlers', () => ({
  generateOtp: jest.fn(() => '123456'), 
}));
const app=createTestApp();
app.post('/generate-checkout-otp', nurseController.generateCheckoutOtp);

describe('POST /generate-checkout-otp', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test('should return 400 if dateId is missing', async () => {
    const res = await request(app).post('/generate-checkout-otp').send({});
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Missing dateId.');
  });

  test('should return 404 if slot is not found', async () => {
    SlotAssignment.findOne.mockResolvedValue(null);

    const res = await request(app)
      .post('/generate-checkout-otp')
      .send({ dateId: '64a123abc456def789000000' });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Slot or date entry not found.');
  });

  test('should return 200 with OTP if valid dateId is given', async () => {
    const mockDateId = new mongoose.Types.ObjectId();

    const mockSlot = {
      dates: [
        {
          _id: mockDateId,
          checkOutOtp: null,
          set checkOutOtp(value) {
            this._checkOutOtp = value;
          },
          get checkOutOtp() {
            return this._checkOutOtp;
          }
        },
      ],
      save: jest.fn().mockResolvedValue(true),
    };

    mockSlot.dates.id = jest.fn().mockReturnValue(mockSlot.dates[0]);

    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app)
      .post('/generate-checkout-otp')
      .send({ dateId: mockDateId.toString() });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Checkout OTP generated.');
    expect(res.body.otp).toBe('123456');
    expect(mockSlot.save).toHaveBeenCalled();
  });
});
