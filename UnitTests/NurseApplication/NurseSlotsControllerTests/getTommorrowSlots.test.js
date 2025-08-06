const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const UserSubscription = require("../../../Models/UserSubscriptionModel");
const nurseSlotsController = require('../../../NurseApplication/Controllers/nurseSlotsController')

jest.mock("../../../Models/SlotAssignmentModel", () => ({
  find: jest.fn()
}));

jest.mock("../../../Models/UserSubscriptionModel", () => ({
  find: jest.fn()
}));
const app = createTestApp();
app.get('/nurse/getTomorrowSlots', nurseSlotsController.getTomorrowSlots)

describe("GET /nurse/getTomorrowSlots", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return empty array when no slots are found", async () => {
    SlotAssignment.find.mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue([]),
    });
    UserSubscription.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          { _id: "sub1", userId: "user1", paymentStatus: "paid" },
        ]),
      }),
    });


    const response = await request(app)
      .get("/nurse/getTomorrowSlots")
      .set("nurseId", "123");
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.tomorrowSlots).toEqual([]);
    expect(response.body.count).toBe(0);
  });

  it("should return tomorrow's slots when found", async () => {
    SlotAssignment.find.mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue([
        {
          userId: {
            _id: "user1",
            profile: {
              fullName: "Test User",
              address: "Test Address",
            },
            phoneNumber: "1234567890",
          },
          packageName: "Standard",
          dates: [
            {
              _id: "date1",
              date: new Date(Date.now() + 24 * 60 * 60 * 1000), // tomorrow
              timeSlot: "10:00 AM - 11:00 AM",
            },
          ],
        },
      ]),
    });

    UserSubscription.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          { _id: "sub1", userId: "user1", paymentStatus: "paid" },
        ]),
      }),
    });

    const response = await request(app)
      .get("/nurse/getTomorrowSlots")
      .set("nurseId", "123");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.tomorrowSlots.length).toBe(1);
    expect(response.body.tomorrowSlots[0].userName).toBe("Test User");
  });
});
