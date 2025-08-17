const request = require('supertest');
const {createTestApp} = require('../../setUpTestApp')
const babyController = require('../../../UserApplication/Controllers/babyController'); 
const Baby = require('../../../Models/BabyModel'); 
jest.mock('../../../Models/BabyModel');

const app = createTestApp();
app.use((req, res, next) => {
  req.userId = 'mockUserId';
  next();
});


app.delete('/delete-baby/:id', babyController.deleteBaby);

describe('DELETE /delete-baby/:id', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test('should delete baby successfully (200)', async () => {
    const mockBaby = {
      _id: 'baby123',
      userId: 'mockUserId',
    };

    Baby.findOneAndDelete.mockResolvedValue(mockBaby);

    const res = await request(app).delete('/delete-baby/baby123');

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Baby deleted successfully');
    expect(Baby.findOneAndDelete).toHaveBeenCalledWith({ _id: 'baby123', userId: 'mockUserId' });
  });

  test('should return 404 if baby not found', async () => {
    Baby.findOneAndDelete.mockResolvedValue(null);

    const res = await request(app).delete('/delete-baby/baby123');

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Baby not found');
  });

  test('should return 500 on internal error', async () => {
    Baby.findOneAndDelete.mockRejectedValue(new Error('Database error'));

    const res = await request(app).delete('/delete-baby/baby123');

    expect(res.status).toBe(500);
    expect(res.body.message).toBe('Failed to delete baby');
    expect(res.body.error).toBe('Database error');
  });
});
