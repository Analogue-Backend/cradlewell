const request = require('supertest');
const { createTestApp } = require('../../setUpTestApp');
const paymentController = require('../../../UserApplication/Controllers/paymentController');
const UserSubscription = require('../../../Models/UserSubscriptionModel');
const crypto = require('crypto');

jest.mock('../../../Models/UserSubscriptionModel');
// jest.mock('crypto');

const app = createTestApp();
app.post('/verify-subscription-payment', paymentController.verifySubscriptionPayment);

describe('verifySubscriptionPayment', () => {
  const mockSubscription = {
    _id: 'sub123',
    paymentStatus: 'pending',
    razorpayPaymentId: null,
    subscribedAt: null,
    endDate: '2025-12-31T00:00:00.000Z',
    expiresAt: null,
    save: jest.fn().mockResolvedValue(true)
  };

  const validData = {
    razorpay_order_id: 'order123',
    razorpay_payment_id: 'payment123',
    razorpay_signature: 'validsignature',
    subscriptionId: 'sub123',
  };

  beforeEach(() => {
    jest.clearAllMocks();

    const mockHmac = {
    update: jest.fn().mockReturnThis(),
    digest: jest.fn().mockReturnValue('validsignature'),
  };

  jest.spyOn(crypto, 'createHmac').mockReturnValue(mockHmac);
  });

  it('should verify payment and activate subscription', async () => {
    UserSubscription.findById.mockResolvedValue(mockSubscription);

    const response = await request(app)
      .post('/verify-subscription-payment')
      .send(validData);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Payment verified and subscription activated');
    expect(mockSubscription.paymentStatus).toBe('paid');
    expect(mockSubscription.razorpayPaymentId).toBe(validData.razorpay_payment_id);
    expect(UserSubscription.findById).toHaveBeenCalledWith('sub123');
    expect(mockSubscription.save).toHaveBeenCalled();
  });

  it('should return 400 for invalid signature', async () => {
    // Override digest to simulate mismatch
    crypto.createHmac().digest.mockReturnValue('invalidsignature');

    const response = await request(app)
      .post('/verify-subscription-payment')
      .send(validData);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Invalid signature');
  });

  it('should return 404 if subscription not found', async () => {
    UserSubscription.findById.mockResolvedValue(null);

    const response = await request(app)
      .post('/verify-subscription-payment')
      .send(validData);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Subscription not found');
  });

  it('should return 400 if already paid', async () => {
    const paidSubscription = { ...mockSubscription, paymentStatus: 'paid' };
    UserSubscription.findById.mockResolvedValue(paidSubscription);

    const response = await request(app)
      .post('/verify-subscription-payment')
      .send(validData);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Payment already verified');
  });

  it('should return 500 on error', async () => {
    UserSubscription.findById.mockRejectedValue(new Error('DB error'));

    const response = await request(app)
      .post('/verify-subscription-payment')
      .send(validData);

    expect(response.status).toBe(500);
    expect(response.body.message).toBe('Payment verification failed');
  });
});
