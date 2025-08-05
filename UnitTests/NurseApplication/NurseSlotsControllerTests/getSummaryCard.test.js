const request = require('supertest');
const { createTestApp } = require('../../setUpTestApp')
const moment = require('moment');
const SlotAssignment = require('../../../Models/SlotAssignmentModel');
const nurseSlotsController = require('../../../NurseApplication/Controllers/nurseSlotsController')

jest.mock('../../../Models/SlotAssignmentModel');

const app = createTestApp();
app.get('/getSummaryCard', nurseSlotsController.getSummaryCard)
app.use((req, res, next) => {
    req.nurseId = mockNurseId;
    next();
});

describe('GET /getSummaryCard - getSummaryCard', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    test('should return correct summary for today and this week', async () => {
        const today = moment().startOf('day');
        const weekStart = moment().startOf('isoWeek');
        const weekEnd = moment().endOf('isoWeek');

        SlotAssignment.find.mockResolvedValue([
            {
                primaryNurse: 'mockNurseId123',
                dates: [
                    {
                        date: today.toISOString(),
                        isCheckInCompleted: true,
                        isCheckoutCompleted: true,
                        timeSlot: '7:00 AM - 9:00 AM'
                    },
                    {
                        date: today.clone().add(1, 'day').toISOString(), // Not today
                        isCheckInCompleted: true,
                        isCheckoutCompleted: true,
                        timeSlot: '10:00 AM - 12:00 PM'
                    },
                    {
                        date: weekStart.clone().add(2, 'days').toISOString(), // Inside week
                        isCheckInCompleted: true,
                        isCheckoutCompleted: true,
                        timeSlot: '1:00 PM - 2:00 PM'
                    },
                    {
                        date: weekEnd.clone().add(1, 'day').toISOString(), // Outside week
                        isCheckInCompleted: true,
                        isCheckoutCompleted: true,
                        timeSlot: '3:00 PM - 5:00 PM'
                    },
                ]
            }
        ]);

        const response = await request(app).get('/getSummaryCard');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({
            todaySlotCount: 1,
            attendanceHoursToday: "2.0 hrs",
            attendanceHoursThisWeek: "5.0 hrs" // corrected from "3.0 hrs"
        });
    });

    test('should handle empty slot results', async () => {
        SlotAssignment.find.mockResolvedValue([]);

        const response = await request(app).get('/getSummaryCard');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({
            todaySlotCount: 0,
            attendanceHoursToday: "0.0 hrs",
            attendanceHoursThisWeek: "0.0 hrs"
        });
    });

    test('should return 500 on Internal Server error', async () => {
        SlotAssignment.find.mockRejectedValue(new Error('DB error'));

        const response = await request(app).get('/getSummaryCard');

        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({ error: "Internal server error" });
    });
});
