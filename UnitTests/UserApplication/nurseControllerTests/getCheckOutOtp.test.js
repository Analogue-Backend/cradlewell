const request = require("supertest");
const { createTestApp } = require('../../setUpTestApp')
const mongoose = require("mongoose");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const nurseController = require('../../../UserApplication/Controllers/nurseController');

const app=createTestApp();
app.get('/get-checkout-otp/:dateId', nurseController.getCheckOutOtp);
jest.mock("../../../Models/SlotAssignmentModel");


describe("GET /get-checkout-otp/:dateId", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if dateId is missing", async () => {
    const res = await request(app).get("/get-checkout-otp/");
    expect(res.statusCode).toBe(404); 
  });

  test("should return 404 if slot is not found", async () => {
    SlotAssignment.findOne.mockResolvedValue(null);

    const res = await request(app).get("/get-checkout-otp/fakeDateId");
    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe("Slot with the specified date not found.");
  });

  test("should return 404 if date entry not found", async () => {
    const mockSlot = {
      dates: {
        id: jest.fn().mockReturnValue(null)
      }
    };

    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app).get("/get-checkout-otp/validDateId");
    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe("Date entry not found in slot.");
  });

  test("should return 200 with OTP if valid dateId is given", async () => {
    const mockDateEntry = {
      checkOutOtp: "6789"
    };

    const mockSlot = {
      dates: {
        id: jest.fn().mockReturnValue(mockDateEntry)
      }
    };

    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const res = await request(app).get("/get-checkout-otp/validDateId");
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.checkOutOtp).toBe("6789");
  });
});
