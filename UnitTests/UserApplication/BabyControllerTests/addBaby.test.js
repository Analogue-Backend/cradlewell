const request = require("supertest");
const { createTestApp } =require('../../setUpTestApp')
const User = require("../../../Models/UserModel");
const Baby = require("../../../Models/BabyModel");
const { handleFileUpload } = require("../../../middlewares/auth");

const babyController = require("../../../UserApplication/Controllers/babyController");

jest.mock("../../../Models/UserModel");
jest.mock("../../../Models/BabyModel");
jest.mock("../../../middlewares/auth");

const app=createTestApp();
app.post("/add-baby",babyController.addBaby);
const mockUserId = "64a5b7695fcd9b00125d64d8"; 
jest.mock('../../../middlewares/auth', () => ({
  protect: (req, res, next) => {
    req.userId = 'mockUserId';
    next();
  }
}));

describe('POST /add-baby', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

 test('should add a baby successfully', async () => {
  const mockUserId = '64b1eac7a1b3de001e99d94b';

  User.findById = jest.fn().mockResolvedValue({ _id: mockUserId });

  Baby.prototype.save = jest.fn().mockResolvedValue(true);

  const res = await request(app).post('/add-baby')
    .send({
      name: 'Anya',
      dob: '2023-08-01',
      age: '1',
      aadharNumber: '123456789012',
      gender: 'Female',
      birthWeight: '3.2',
      birthWeightUnit:'kg',
      height: '50',
      heightUnit :'cm',
      headCircumference: '34',
      headCircumferenceUnit:'cm',
      feeding: 'Mixed',
      vaccine: 'HepB',
      healthStatus: ['Full-term healthy baby'],
      hasMedicalHistory: 'false',
      note: 'All good',
    });

  console.log(res.body);
  expect(res.status).toBe(200);
  expect(res.body.message).toBe('Baby added successfully');
  expect(Baby.prototype.save).toHaveBeenCalled();
});

  test('should return 400 if required fields are missing', async () => {
    User.findById.mockResolvedValue({ _id: 'mockUserId' });

    const res = await request(app).post('/add-baby')
      .send({
        // name is missing
        dob: '2022-05-01',
        age: 2,
        gender: 'Male',
        birthWeight: 3.2,
        height: 50,
        headCircumference: 34,
        feeding: 'Breastfeeding',
        vaccine: 'BCG',
        healthStatus: 'Full-term healthy baby',
        hasMedicalHistory: false,
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/required/i);
  });

  test('should return 404 if user not found', async () => {
    User.findById.mockResolvedValue(null);

    const res = await request(app)
      .post('/add-baby')
      .send({
        name: 'Baby John',
        dob: '2022-05-01',
        age: 2,
        gender: 'Male',
        birthWeight: 3.2,
        height: 50,
        headCircumference: 34,
        feeding: 'Breastfeeding',
        vaccine: 'BCG',
        healthStatus: 'Healthy',
        hasMedicalHistory: false,
      });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('User not found');
  });
});
