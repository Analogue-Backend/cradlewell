const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const deleteAccountController = require("../../../UserApplication/Controllers/deleteAccountController");

const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const UserSubscription = require("../../../Models/UserSubscriptionModel");
const DeleteAccount = require("../../../Models/deleteAccountModel");
const User = require("../../../Models/UserModel");
const Booking = require("../../../Models/Booking");
const Baby = require("../../../Models/BabyModel");

jest.mock("../../../Models/SlotAssignmentModel");
jest.mock("../../../Models/UserSubscriptionModel");
jest.mock("../../../Models/deleteAccountModel");
jest.mock("../../../Models/UserModel");
jest.mock("../../../Models/Booking");
jest.mock("../../../Models/BabyModel");

const reason = "Mywish i will delete";
const mockUserId = "123";

const app = createTestApp();
app.use((req, res, next) => {
  if (req.headers["x-user-id"]) {
    req.userId = req.headers["x-user-id"];
  }
  next();
});

app.post("/delete-account", deleteAccountController.deleteAccount);

describe("POST /delete-account", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if no reason provided", async () => {
    const res = await request(app)
      .post("/delete-account")
      .set("x-user-id", mockUserId)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Reason is required");
  });

  test("should return 404 if user not found", async () => {
    User.findById.mockResolvedValue(null);

    const res = await request(app)
      .post("/delete-account")
      .set("x-user-id", mockUserId)
      .send({ reason });

    expect(User.findById).toHaveBeenCalledWith(mockUserId);
    expect(res.status).toBe(404);
    expect(res.body.message).toBe("User not found");
  });

  test("should return 500 Internal Server Error if something goes wrong", async () => {
    User.findById.mockRejectedValue(new Error("DB failure"));

    const res = await request(app)
      .post("/delete-account")
      .set("x-user-id", mockUserId)
      .send({ reason });

    expect(User.findById).toHaveBeenCalledWith(mockUserId);
    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Internal server error");
  });

  test("should delete account and related data successfully", async () => {
    const mockUser = {
      _id: mockUserId,
      profile: { fullName: "Charan" },
      phoneNumber: "951564123",
    };

    User.findById.mockResolvedValue(mockUser);
    DeleteAccount.create.mockResolvedValue({ _id: "delete123" });
    Booking.deleteMany.mockResolvedValue({ deletedCount: 3 });
    Baby.deleteMany.mockResolvedValue({ deletedCount: 2 });
    UserSubscription.deleteMany.mockResolvedValue({ deletedCount: 1 });
    SlotAssignment.deleteMany.mockResolvedValue({ deletedCount: 1 });
    User.findByIdAndDelete.mockResolvedValue({ _id: mockUserId });

    const res = await request(app)
      .post("/delete-account")
      .set("x-user-id", mockUserId)
      .send({ reason });

    expect(User.findById).toHaveBeenCalledWith(mockUserId);
    expect(DeleteAccount.create).toHaveBeenCalledWith({
      userName: mockUser.profile.fullName,
      phone: mockUser.phoneNumber,
      reason,
    });
    expect(Booking.deleteMany).toHaveBeenCalledWith({ nurseId: mockUserId });
    expect(Baby.deleteMany).toHaveBeenCalledWith({ userId: mockUserId });
    expect(UserSubscription.deleteMany).toHaveBeenCalledWith({
      userId: mockUserId,
    });
    expect(SlotAssignment.deleteMany).toHaveBeenCalledWith({
      userId: mockUserId,
    });
    expect(User.findByIdAndDelete).toHaveBeenCalledWith(mockUserId);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe(
      "Account and related data deleted successfully"
    );
  });
});
