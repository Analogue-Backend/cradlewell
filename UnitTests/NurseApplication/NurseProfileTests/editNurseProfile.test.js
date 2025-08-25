const request = require('supertest');
const NurseModel = require('../../../Models/NurseModel');
const { createTestApp } = require('../../setUpTestApp');
const { updateFileUpload } = require('../../../middlewares/auth');
const validation = require('../../../middlewares/validation');
const nurseController = require('../../../NurseApplication/Controllers/nurseController');

jest.mock('../../../Models/NurseModel');
jest.mock('../../../middlewares/auth');
jest.mock('../../../middlewares/validation');

const app = createTestApp();
app.put('/edit-profile', nurseController.editNurseProfile);

describe('PUT /edit-profile', () => {
  const nurseId = '64d2fa80b9cfc1e3a2f3b7d9';

  beforeEach(() => {
    jest.clearAllMocks();
  });
test('should update profile successfully', async () => {
  const mockNurse = {
    _id: nurseId,
    profile: {
      image: 'old-image.jpg',
      document: 'old-doc.pdf'
    },
    save: jest.fn().mockResolvedValue(true)
  };

  NurseModel.findById.mockResolvedValue(mockNurse);

  validation.requiredFeilds.mockReturnValue(null);
  validation.validEmail.mockReturnValue(null);
  validation.validateName.mockReturnValue(null);
  validation.validateDOB.mockReturnValue(null);
  validation.validateAddress.mockReturnValue(null);

  // mock upload results
  updateFileUpload.mockResolvedValueOnce('uploads/new-image.jpg');   // for image
  updateFileUpload.mockResolvedValueOnce('uploads/new-doc.pdf');     // for document

  const res = await request(app)
    .put('/edit-profile')
    .set('nurseId', nurseId)
    .field('fullName', 'Sravani')
    .field('email', 'sravani@example.com')
    .field('aadhaarNumber', '123456789012')
    .field('gender', 'Female')
    .field('dob', '1995-05-01')
    .field('qualification', 'B.Sc Nursing')
    .field('specialization', 'Pediatrics')
    .field('experience', '3 years')
    .field('preferredWorkingHours', '9AM-5PM')
    .field('address', 'Hyderabad')
    .field('time', 'Morning')
    // Fake file buffers instead of real files
    .attach('image', Buffer.from('fake image'), 'test.png')
    .attach('document', Buffer.from('fake document'), 'doc.pdf');

  expect(res.statusCode).toBe(200);
  expect(res.body.message).toBe('Profile updated successfully');
  expect(mockNurse.save).toHaveBeenCalled();
});

 
  test('should return 404 if nurse not found', async () => {
    NurseModel.findById.mockResolvedValue(null);

    const res = await request(app)
      .put('/edit-profile')
      .set('nurseId', nurseId)
      .field('fullName', 'Test');

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe('Nurse not found');
  });

  test('should return 400 if validation fails', async () => {
    NurseModel.findById.mockResolvedValue({ profile: {}, save: jest.fn() });
    validation.requiredFeilds.mockReturnValue('Full name is required');

    const res = await request(app)
      .put('/edit-profile')
      .set('nurseId', nurseId)
      .field('fullName', '');

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Full name is required');
  });

  test('should return 500 on server error', async () => {
    NurseModel.findById.mockRejectedValue(new Error('DB Error'));

    const res = await request(app)
      .put('/edit-profile')
      .set('nurseId', nurseId);

    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe('Error updating profile');
  });
});
