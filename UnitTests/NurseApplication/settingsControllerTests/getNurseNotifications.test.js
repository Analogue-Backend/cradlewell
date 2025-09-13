const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const { getNotificationsByUser } = require("../../../NurseApplication/Controllers/notificationController");
const Notification = require("../../../Models/notificationModel");
const mongoose = require("mongoose");

jest.mock("../../../Models/notificationModel");

const app = createTestApp();
app.get("/nurse-notifications", (req, res, next) => {
  req.nurseId = req.headers["x-nurse-id"];
  getNotificationsByUser(req, res, next);
});

describe("GET /nurse-notifications", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if userId is invalid", async () => {
    jest.spyOn(mongoose.Types.ObjectId, "isValid").mockReturnValue(false);

    const res = await request(app).get("/nurse-notifications").set("x-nurse-id", "invalid-id");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Invalid userId" });
  });

  test("should return empty notifications if none exist", async () => {
    jest.spyOn(mongoose.Types.ObjectId, "isValid").mockReturnValue(true);
    Notification.find.mockReturnValue({
      sort: jest.fn().mockResolvedValue([]),
    });

    const res = await request(app).get("/nurse-notifications").set("x-nurse-id", new mongoose.Types.ObjectId().toString());

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Notifications fetched successfully");
    expect(res.body.count).toBe(0);
    expect(res.body.notifications).toEqual([]);
  });

  test("should return mapped notifications for the user", async () => {
    jest.spyOn(mongoose.Types.ObjectId, "isValid").mockReturnValue(true);

    const fakeNotifications = [
      {
        _id: new mongoose.Types.ObjectId(),
        title: "Em ledhu",
        body: "no body",
        createdAt: new Date("2025-09-12"),
        type: "alert",
        recipients: [{ userId: new mongoose.Types.ObjectId(), read: true }],
      },
      {
        _id: new mongoose.Types.ObjectId(),
        title: "Em ledhu 2",
        body: "head",
        createdAt: new Date("2025-09-11"),
        type: undefined, 
        recipients: [{ userId: new mongoose.Types.ObjectId(), read: false }],
      },
    ];

    Notification.find.mockReturnValue({
      sort: jest.fn().mockResolvedValue(fakeNotifications),
    });

    const res = await request(app).get("/nurse-notifications").set("x-nurse-id", new mongoose.Types.ObjectId().toString());

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Notifications fetched successfully");
    expect(res.body.count).toBe(2);

    const [first, second] = res.body.notifications;
    expect(first).toMatchObject({
      title: "Em ledhu",
      body: "no body",
      read: true,
      type: "alert",
    });
    expect(second).toMatchObject({
      title: "Em ledhu 2",
      body: "head",
      read: false,
      type: "general",
    });
  });

  test("should return 500 if DB error occurs", async () => {
    jest.spyOn(mongoose.Types.ObjectId, "isValid").mockReturnValue(true);
    Notification.find.mockImplementation(() => {
      throw new Error("DB failure");
    });

    const res = await request(app).get("/nurse-notifications").set("x-nurse-id", new mongoose.Types.ObjectId().toString());

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Server Error");
    expect(res.body.error).toBe("DB failure");
  });
  test("Should return 500 and  Internal Server Error",async ()=>{
    const res=await request(app).get("/nurse-notifications").set("x-user-id","123").send({});
    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Server Error");
  })
});
