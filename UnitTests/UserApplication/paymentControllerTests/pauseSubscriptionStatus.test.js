const request = require('supertest');
const { createTestApp } = require('../../setUpTestApp'); // adjust path as needed
const UserSubscription = require('../../../Models/UserSubscriptionModel'); // adjust path as needed
const app = createTestApp();
const paymentController = require('../../../UserApplication/Controllers/paymentController'); // adjust path as needed

app.post('/pauseSubscriptionStatus', paymentController.pauseSubscription);

jest.mock('../../../Models/UserSubscriptionModel');

describe('POST /pauseSubscriptionStatus', () => {
  const userId = 'user123';
  const subscriptionId = 'sub123';
  const pauseDates = ['2025-08-02', '2025-08-03'];
  const reason = 'Going on vacation';

  const mockSubscription = {
    _id: subscriptionId,
    userId,
    paymentStatus: 'paid',
    pauseDates: [new Date('2025-08-01')],
    pauseReasons: [{ date: new Date('2025-08-01'), reason: 'Sick' }],
    endDate: new Date('2025-08-05'),
    save: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return 400 if invalid input', async () => {
    const response = await request(app)
      .post('/pauseSubscriptionStatus')
      .set('userId', userId)
      .send({ subscriptionId });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe('Invalid pause request. Select up to 3 dates.');
  });

  it('should return 404 if subscription not found', async () => {
    UserSubscription.findOne.mockResolvedValue(null);

    const response = await request(app)
      .post('/pauseSubscriptionStatus')
      .set('userId', userId)
      .send({ subscriptionId, pauseDates, reason });

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe('Subscription not found');
  });

  it('should add new pauseDates and extend endDate', async () => {
    UserSubscription.findOne.mockResolvedValue(mockSubscription);

    const response = await request(app)
      .post('/pauseSubscriptionStatus')
      .set('userId', userId)
      .send({ subscriptionId, pauseDates, reason });

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe('Pause request submitted successfully');
    expect(mockSubscription.save).toHaveBeenCalled();
    expect(response.body.addedPauseDates.length).toBe(2);
  });

  it('should return 500 on error', async () => {
    UserSubscription.findOne.mockRejectedValue(new Error('DB error'));

    const response = await request(app)
      .post('/pauseSubscriptionStatus')
      .set('userId', userId)
      .send({ subscriptionId, pauseDates, reason });

    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe('Internal server error');
  });
});
