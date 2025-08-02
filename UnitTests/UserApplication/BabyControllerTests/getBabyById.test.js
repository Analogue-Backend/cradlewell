const request = require('supertest');
const { createTestApp } = require('../../setUpTestApp');
const Baby = require('../../../Models/BabyModel');
const babyController = require('../../../UserApplication/Controllers/babyController');

jest.mock('../../../Models/BabyModel'); 

const app = createTestApp();


app.get('/getBaby/:id', (req, res) => {
  req.userId = 'mockUserId123'; 
  babyController.getBabyById(req, res);
});

describe('GET /getBaby/:id', () => {
  test('should return baby details if baby exists and belongs to the user', async () => {
    const mockBaby = {
      _id: 'baby123',
      userId: 'mockUserId123',
      name: 'Mock Baby',
      gender: 'Male',
    };

    Baby.findOne.mockResolvedValue(mockBaby);

    const res = await request(app).get('/getBaby/baby123');

    expect(res.statusCode).toBe(200);
    expect(res.body.baby).toEqual(mockBaby);
  });

  test('should return 404 if baby does not exist or does not belong to user', async () => {
    Baby.findOne.mockResolvedValue(null);

    const res = await request(app).get('/getBaby/nonexistent');

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe('Baby not found');
  });

  test('should return 500 if there is a server error', async () => {
    Baby.findOne.mockRejectedValue(new Error('Database error'));

    const res = await request(app).get('/getBaby/baby123');

    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe('Failed to fetch baby');
    expect(res.body.error).toBe('Database error');
  });
});
