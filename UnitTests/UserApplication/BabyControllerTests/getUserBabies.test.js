const request = require('supertest');
const  { createTestApp } = require('../../setUpTestApp');
const Baby = require('../../../Models/BabyModel'); 

const babyController = require('../../../UserApplication/Controllers/babyController')

jest.mock('../../../Models/BabyModel'); 

const app=createTestApp();
app.get('/getUserBabies', (req, res) => {

  req.userId = 'mockUserId123';
  babyController.getUserBabies(req, res);
});

describe('GET /getUserBabiess', () => {
  test('should return list of babies for valid userId', async () => {
    const mockBabies = [
      {
        _id: '1',
        userId: 'mockUserId123',
        name: 'Baby One',
        gender: 'Female',
      },
    ];

    Baby.find.mockResolvedValue(mockBabies);

    const res = await request(app).get('/getUserBabies');

    expect(res.statusCode).toBe(200);
    expect(res.body.babies).toEqual(mockBabies);
  });

  test('should return 404 if no babies found', async () => {
    Baby.find.mockResolvedValue([]);

    const res = await request(app).get('/getUserBabies');

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe('No baby found');
  });

  test('should return 500 on server error', async () => {
    Baby.find.mockRejectedValue(new Error('DB error'));

    const res = await request(app).get('/getUserBabies');

    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe('Failed to fetch babies');
    expect(res.body.error).toBe('DB error');
  });
});
