// const request = require("supertest");
// const { createTestApp } = require("../../setUpTestApp");
// const SlotAssignment = require("../../../Models/SlotAssignmentModel");


// jest.mock("../../../middlewares/handlers", () => ({
//   handleFileUpload: jest.fn(),
// }));
// const { handleFileUpload } = require("../../../middlewares/handlers");

// const nurseSlotController = require("../../../NurseApplication/Controllers/forceCheckinsController");
// jest.mock("../../../Models/SlotAssignmentModel");

// const app = createTestApp();
// app.post("/forceCheckin", nurseSlotController.forceCheckin);

// describe("POST /forceCheckin", () => {
//   const validPayload = {
//     subscriptionId: "sub123",
//     dateId: "date123",
//     latitude: "12.345",
//     longitude: "67.890",
//   };

//   afterEach(() => {
//     jest.clearAllMocks();
//   });

// //   const attachSelfie = (req) =>
// //     req.attach("selfie", Buffer.from("mock image content"), "mockSelfie.jpg");

//   it("should return 400 if required fields are missing", async () => {
//     const res = await request(app).post("/forceCheckin").field("dummy", "");
//     expect(res.status).toBe(400);
//     expect(res.body.message).toBe("Missing required fields.");
//   });

//   it("should return 404 if slot is not found", async () => {
//     SlotAssignment.findOne.mockResolvedValue(null);

//     const res = await attachSelfie(
//       request(app)
//         .post("/forceCheckin")
//         .field("subscriptionId", validPayload.subscriptionId)
//         .field("dateId", validPayload.dateId)
//         .field("latitude", validPayload.latitude)
//         .field("longitude", validPayload.longitude)
//     );

//     expect(res.status).toBe(404);
//     expect(res.body.message).toBe("Slot not found.");
//   });

//   it("should return 404 if date is not found in slot", async () => {
//     const mockSlot = {
//       dates: { id: jest.fn().mockReturnValue(null) },
//     };

//     SlotAssignment.findOne.mockResolvedValue(mockSlot);

//     const res = await attachSelfie(
//       request(app)
//         .post("/forceCheckin")
//         .field("subscriptionId", validPayload.subscriptionId)
//         .field("dateId", validPayload.dateId)
//         .field("latitude", validPayload.latitude)
//         .field("longitude", validPayload.longitude)
//     );

//     expect(res.status).toBe(404);
//     expect(res.body.message).toBe("Date not found.");
//   });

//   it("should return 409 if already checked in", async () => {
//     const mockDate = { isCheckInCompleted: true };
//     const mockSlot = {
//       dates: { id: jest.fn().mockReturnValue(mockDate) },
//     };

//     SlotAssignment.findOne.mockResolvedValue(mockSlot);

//     const res = await attachSelfie(
//       request(app)
//         .post("/forceCheckin")
//         .field("subscriptionId", validPayload.subscriptionId)
//         .field("dateId", validPayload.dateId)
//         .field("latitude", validPayload.latitude)
//         .field("longitude", validPayload.longitude)
//     );

//     expect(res.status).toBe(409);
//     expect(res.body.message).toBe("Already checked in.");
//   });

//   it("should return 500 if selfie upload fails", async () => {
//     const mockDate = { isCheckInCompleted: false };
//     const mockSlot = {
//       dates: { id: jest.fn().mockReturnValue(mockDate) },
//     };

//     SlotAssignment.findOne.mockResolvedValue(mockSlot);
//     handleFileUpload.mockResolvedValue(null); // Simulate failure

//     const res = await attachSelfie(
//       request(app)
//         .post("/forceCheckin")
//         .field("subscriptionId", validPayload.subscriptionId)
//         .field("dateId", validPayload.dateId)
//         .field("latitude", validPayload.latitude)
//         .field("longitude", validPayload.longitude)
//     );

//     expect(res.status).toBe(500);
//     expect(res.body.message).toBe("Selfie upload failed.");
//   });

//   it("should complete force checkin and return 200", async () => {
//     const mockDate = {};
//     const mockSlot = {
//       dates: { id: jest.fn().mockReturnValue(mockDate) },
//       save: jest.fn().mockResolvedValue(),
//     };

//     SlotAssignment.findOne.mockResolvedValue(mockSlot);
//     handleFileUpload.mockResolvedValue("https://cloud/selfie.jpg");

//     const res = await attachSelfie(
//       request(app)
//         .post("/forceCheckin")
//         .field("subscriptionId", validPayload.subscriptionId)
//         .field("dateId", validPayload.dateId)
//         .field("latitude", validPayload.latitude)
//         .field("longitude", validPayload.longitude)
//     );

//     expect(res.status).toBe(200);
//     expect(res.body.message).toBe("Force checkin successful.");
//     expect(mockSlot.save).toHaveBeenCalled();
//   });

//   it("should return 500 on server error", async () => {
//     SlotAssignment.findOne.mockRejectedValue(new Error("DB error"));

//     const res = await attachSelfie(
//       request(app)
//         .post("/forceCheckin")
//         .field("subscriptionId", validPayload.subscriptionId)
//         .field("dateId", validPayload.dateId)
//         .field("latitude", validPayload.latitude)
//         .field("longitude", validPayload.longitude)
//     );

//     expect(res.status).toBe(500);
//     expect(res.body.message).toBe("Internal Server Error");
//   });
// });
