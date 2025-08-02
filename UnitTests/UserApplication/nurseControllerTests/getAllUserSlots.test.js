const request = require("supertest");
const mongoose = require("mongoose");
const { createTestApp } = require('../../setUpTestApp')
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const nurseController = require('../../../UserApplication/Controllers/nurseController')


jest.mock("../../../Models/SlotAssignmentModel");
const app = createTestApp();
const mockUserId = new mongoose.Types.ObjectId().toString();

app.use((req, res, next) => {
    req.userId = mockUserId;
    next();
});

app.get('/user-slots', nurseController.getAllUserSlots);

describe("GET /user-slots", () => {


    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("should return slots for the user", async () => {
        const mockSlots = [
            { _id: new mongoose.Types.ObjectId(), userId: mockUserId, date: "2025-08-01", time: "10:00 AM" },
            { _id: new mongoose.Types.ObjectId(), userId: mockUserId, date: "2025-08-02", time: "2:00 PM" }
        ];

        SlotAssignment.find.mockResolvedValue(mockSlots);

        const res = await request(app).get("/user-slots"); // Use the correct route path

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.slots).toHaveLength(2);
        expect(SlotAssignment.find).toHaveBeenCalledWith({ userId: mockUserId });
    });

    test("should return 404 if no slots found", async () => {
        SlotAssignment.find.mockResolvedValue([]);

        const res = await request(app).get("/user-slots");

        expect(res.status).toBe(404);
        expect(res.body.success).toBe(false);
        expect(res.body.message).toBe("No slots found");
    });

    test("should return 500 on server error", async () => {
        SlotAssignment.find.mockRejectedValue(new Error("DB error"));

        const res = await request(app).get("/user-slots");

        expect(res.status).toBe(500);
        expect(res.body.success).toBe(false);
        expect(res.body.message).toBe("Server error");
    });
});
