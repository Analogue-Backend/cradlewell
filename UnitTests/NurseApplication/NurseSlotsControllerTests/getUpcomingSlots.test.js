const request = require("supertest");
const moment = require("moment");
const { createTestApp } = require("../../setUpTestApp");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const UserSubscription = require("../../../Models/UserSubscriptionModel");
const nurseSlotsController = require("../../../NurseApplication/Controllers/nurseSlotsController");

jest.mock("../../../Models/SlotAssignmentModel", () => ({
  find: jest.fn(),
}));

jest.mock("../../../Models/UserSubscriptionModel", () => ({
  find: jest.fn(),
}));

const app = createTestApp();
app.get("/nurse/getUpcomingSlots", nurseSlotsController.getUpcomingSlots);

describe("GET /nurse/getUpcomingSlots", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return upcoming slots when found", async () => {
    const tomorrow = moment().add(1, 'day').startOf('day').toDate();

    SlotAssignment.find.mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue([
        {
          userId: {
            _id: "user1",
            profile: {
              fullName: "Test User",
              address: "Test Address"
            },
            phoneNumber: "1234567890"
          },
          packageName: "Premium",
          dates: [
            {
              _id: "date1",
              date: tomorrow,
              timeSlot: "9:00 AM - 10:00 AM"
            }
          ]
        }
      ])
    });

    UserSubscription.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          {
            _id: "sub1",
            userId: "user1",
            paymentStatus: "paid"
          }
        ])
      })
    });

    const response = await request(app)
      .get("/nurse/getUpcomingSlots")
      .set("nurseId", "123");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.upcomingSlots.length).toBe(1);
    expect(response.body.upcomingSlots[0].userName).toBe("Test User");
    expect(response.body.upcomingSlots[0].subscriptionId).toBe("sub1");
  });

  test("should return empty array when no upcoming slots are found", async () => {
    SlotAssignment.find.mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue([])
    });

    UserSubscription.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([])
      })
    });

    const response = await request(app)
      .get("/nurse/getUpcomingSlots")
      .set("nurseId", "123");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.upcomingSlots).toEqual([]);
    expect(response.body.count).toBe(0);
  });

  test("should return 500 if an error occurs", async () => {
    SlotAssignment.find.mockImplementation(() => {
      throw new Error("DB error");
    });

    const response = await request(app)
      .get("/nurse/getUpcomingSlots")
      .set("nurseId", "123");

    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Failed to fetch upcoming slots");
  });
});
