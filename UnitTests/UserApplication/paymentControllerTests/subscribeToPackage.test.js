const request = require('supertest');
const Razorpay = require('razorpay');
const { createTestApp } = require('../../setUpTestApp')
const User = require('../../../Models/UserModel');
const CarePackages = require('../../../Models/CarePackageModel');
const UserSubscription = require('../../../Models/UserSubscriptionModel');
const UserModel = require('../../../Models/UserModel');
jest.mock('razorpay');
const paymentController = require('../../../UserApplication/Controllers/paymentController')


jest.mock('../../../Models/UserModel');
jest.mock('../../../Models/CarePackageModel');
jest.mock('../../../Models/UserSubscriptionModel');
jest.mock('razorpay');

const app = createTestApp();
app.post('/subscribe-to-package', paymentController.subscribeToPackage)

describe('POST /subscribe-to-package', () => {
  const mockUserId = 'user123';
  const mockSubscription = { _id: 'sub123' };
  const mockRazorpayInstance = {
    orders: {
      create: jest.fn()
    }
  };


  beforeEach(() => {
    User.findById.mockReset();
    CarePackages.findById.mockReset();
    UserSubscription.findOne.mockReset();
    UserSubscription.prototype.save = jest.fn().mockResolvedValue();
    Razorpay.mockImplementation(() => mockRazorpayInstance);
    // razorpay.orders.create = jest.fn();
  });

  test('should return 400 if required fields are missing', async () => {
    const res = await request(app)
      .post('/subscribe-to-package')
      .send({})

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Missing required fields");
  });

  test('should return 404 if user not found', async () => {
    User.findById.mockResolvedValue(null);

    const res = await request(app)
      .post('/subscribe-to-package')
      .send({
        carePackageId: 'pkg123',
        selectedTimeSlot: '10:00',
        babyId: 'baby123',
        startDate: '2025-08-01',
      })
      .set('userId', mockUserId);
    expect(res.status).toBe(404);
    expect(res.body.message).toBe("User not found");
  });

  test('should return 404 if care package not found', async () => {
    User.findById.mockResolvedValue({
      _id: mockUserId,
      profile: { isKycVerified: true }
    });

    CarePackages.findById.mockResolvedValue(null);

    const res = await request(app)
      .post('/subscribe-to-package')
      .send({
        carePackageId: 'pkg123',
        selectedTimeSlot: '10:00',
        babyId: 'baby123',
        startDate: '2025-08-01',
      })
      .set('userId', mockUserId);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Care Package not found");
  });

  test('should return 200 and trial activated if trial is used', async () => {
    User.findById.mockResolvedValue({
      _id: mockUserId,
      profile: { isKycVerified: true }
    });

    CarePackages.findById.mockResolvedValue({ price: 2000 });
    UserSubscription.findOne.mockResolvedValue(null);

    const res = await request(app)
      .post('/subscribe-to-package')
      .send({
        carePackageId: 'pkg123',
        selectedTimeSlot: '10:00',
        babyId: 'baby123',
        startDate: '2025-08-01',
        isTrial: true
      })
      .set('userId', mockUserId);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Trial Activated");
  });

    it('should return 200 and razorpay order for paid package', async () => {
   
    User.findById.mockResolvedValue({
      _id: mockUserId,
      profile: { isKycVerified: true }
    });

    CarePackages.findById.mockResolvedValue({
      _id: 'pkg123',
      price: 2000,
      name: 'Standard Package'
    });

    UserSubscription.findOne.mockResolvedValue(null); 
  
    const mockOrder = {
      id: 'order_123',
      amount: 200000,
      currency: 'INR'
    };
    mockRazorpayInstance.orders.create.mockResolvedValue(mockOrder);

    const res = await request(app)
      .post('/subscribe-to-package')
      .send({
        carePackageId: 'pkg123',
        selectedTimeSlot: '10:00 AM',
        babyId: 'baby123',
        startDate: '2025-08-01',
        duration: 30,
        isTrial: false
      })
      .set('userId', mockUserId);

   console.log(res.body)
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Payment Required");
    expect(res.body.orderId).toBe("order_123");
    expect(mockRazorpayInstance.orders.create).toHaveBeenCalledWith({
      amount: 200000,
      currency: 'INR',
      receipt: expect.any(String),
    });
  });

  
});
