const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const mongoose = require("mongoose");
const nurseController = require("../../../UserApplication/Controllers/nurseController");

jest.mock("../../../Models/SlotAssignmentModel");
const app=createTestApp();
app.get('/bookings/today',nurseController.getTodaysUserNurseBooking);

describe("GET /bookings/today", () => {
  const mockUserId = new mongoose.Types.ObjectId();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return today's nurse booking data", async () => {
    const mockSlot = [{
      dates: [{
        _id: mockUserId,
        date: new Date(), 
        timeSlot: "10:00 AM - 11:00 AM"
      }],
      primaryNurse: {
        profile: {
          fullName: "Nurse Joy",
          experience: 5
        },
        phoneNumber: "9876543210"
      },
      babyId: {
        name: "Baby Sam"
      },
      packageName: "Basic Care"
    }];
    const populateSecond = jest.fn().mockResolvedValue(mockSlot);
    const populateFirst = jest.fn().mockReturnValue({ populate: populateSecond });
    SlotAssignment.find.mockReturnValue({ populate: populateFirst });

    const res = await request(app)
      .get("/bookings/today")
      .set("userId", mockUserId.toString());

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Today's nurse booking");
    expect(res.body.data[0].nurseName).toBe("Nurse Joy");
    expect(SlotAssignment.find).toHaveBeenCalledTimes(1);
  });

  test("should return 404 if no bookings found", async () => {
   
     const populateSecond = jest.fn().mockResolvedValue([]);
    const populateFirst = jest.fn().mockReturnValue({ populate: populateSecond });
    SlotAssignment.find.mockReturnValue({ populate: populateFirst });

    const res = await request(app)
      .get("/bookings/today")
      .set("userId", mockUserId.toString());

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe("No bookings for today");
  });

  test("should return 500 if an error occurs", async () => {
    SlotAssignment.find.mockImplementation(() => {
      throw new Error("Database error");
    });

    const res = await request(app)
      .get("/bookings/today")
      .set("userId", mockUserId.toString());

    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe("Server error");
  });
});
