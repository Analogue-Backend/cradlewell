const request = require('supertest');
const { createTestApp } = require('../../setUpTestApp');
const Baby = require('../../../Models/BabyModel');
const babyController = require('../../../UserApplication/Controllers/babyController');

jest.mock('../../../Models/BabyModel');

const app = createTestApp();
app.use((req, res, next) => {
  if (req.headers.userid) {
    req.userId = req.headers.userid;
  }
  next();
});

app.put('/editBaby/:id', babyController.editBaby);


describe('PUT /editBaby/:id', () => {
  const UserId = 'user123';
  const BabyId = 'baby123';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should update the baby and return success response', async () => {
    const mockBaby = {
      _id: BabyId,
      userId: UserId,
    };

    const updatedBabyData = {
      _id: BabyId,
      name: 'Updated Baby',
      dob: '2022-01-01',
      age: 2,
      gender: 'Female',
      birthWeight: '3.2',
      height: '50',
      headCircumference: '35',
      feeding: 'Breastfeeding',
      vaccine: 'BCG',
      healthStatus: 'Healthy',
      hasMedicalHistory: false,
      medicalHistoryFiles: [],
      note: 'All good',
    };

    Baby.findById.mockResolvedValue(mockBaby);
    Baby.findByIdAndUpdate.mockResolvedValue(updatedBabyData);

    const res = await request(app)
      .put(`/editBaby/${BabyId}`)
      .set('Authorization', `Bearer Token`)
      .set('userId', UserId) // simulate req.userId middleware
      .send(updatedBabyData)
      .expect(200);
console.log(res.body)
    expect(res.body.message).toBe('Baby updated successfully');
    expect(res.body.baby.name).toBe('Updated Baby');
  });

  test('should return 403 if baby not found or not authorized', async () => {
    Baby.findById.mockResolvedValue(null);

    const res = await request(app)
      .put(`/editBaby/${BabyId}`)
      .set('userId', UserId)
      .send({ name: 'Updated Baby' })
      .expect(403);

    expect(res.body.message).toBe('Unauthorized or Baby not found');
  });

  test('should return 500 on internal server error', async () => {
    Baby.findById.mockRejectedValue(new Error('DB error'));

    const res = await request(app)
      .put(`/editBaby/${BabyId}`)
      .set('userId', UserId)
      .send({ name: 'Error Case' })
      .expect(500);

    expect(res.body.message).toBe('Failed to update baby');
    expect(res.body.error).toBe('DB error');
  });
});
