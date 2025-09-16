const nurseSlotController = require("../../../NurseApplication/Controllers/forceCheckinsController");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const { handleFileUpload } = require("../../../middlewares/handlers");

jest.mock("../../../Models/SlotAssignmentModel");
jest.mock("../../../middlewares/handlers", () => ({
  handleFileUpload: jest.fn(),
}));


const mockReqRes = (body = {}, files = {}) => {
  const req = { body, files };
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };
  return { req, res };
};

describe("forceCheckin Controller", () => {
  const validBody = {
    subscriptionId: "sub123",
    dateId: "date123",
    latitude: "12.345",
    longitude: "67.890",
  };
  const mockSelfie = { name: "selfie.jpg" };

  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should return 400 if required fields are missing", async () => {
    const { req, res } = mockReqRes({});
    await nurseSlotController.forceCheckin(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "Missing required fields." });
  });

  test("should return 404 if slot not found", async () => {
    SlotAssignment.findOne.mockResolvedValue(null);
    const { req, res } = mockReqRes(validBody, { selfie: mockSelfie });

    await nurseSlotController.forceCheckin(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Slot not found." });
  });

  test("should return 404 if date not found", async () => {
    const mockSlot = { dates: { id: jest.fn().mockReturnValue(null) } };
    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const { req, res } = mockReqRes(validBody, { selfie: mockSelfie });
    await nurseSlotController.forceCheckin(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Date not found." });
  });

  test("should return 409 if already checked in", async () => {
    const mockDate = { isCheckInCompleted: true };
    const mockSlot = { dates: { id: jest.fn().mockReturnValue(mockDate) } };
    SlotAssignment.findOne.mockResolvedValue(mockSlot);

    const { req, res } = mockReqRes(validBody, { selfie: mockSelfie });
    await nurseSlotController.forceCheckin(req, res);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ message: "Already checked in." });
  });

  test("should return 500 if selfie upload fails", async () => {
    const mockDate = { isCheckInCompleted: false };
    const mockSlot = { dates: { id: jest.fn().mockReturnValue(mockDate) } };
    SlotAssignment.findOne.mockResolvedValue(mockSlot);
    handleFileUpload.mockResolvedValue(null);

    const { req, res } = mockReqRes(validBody, { selfie: mockSelfie });
    await nurseSlotController.forceCheckin(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: "Selfie upload failed." });
  });

// test("should complete force checkin successfully", async () => {
//   const validBody = {
//     subscriptionId: "sub123",
//     dateId: "date456",
//     latitude: "17.3850",
//     longitude: "78.4867",
//   };

//   const mockDate = {
//     isCheckInCompleted: false,
//     isForceCheckin: false,
//     forceCheckinTime: null,
//     checkInTime: null,
//     selfie: null,
//     checkoutLocation: {},
//   };

//   const mockSlot = {
//     dates: { id: jest.fn().mockReturnValue(mockDate) },
//     save: jest.fn().mockResolvedValue(),
//   };

//   SlotAssignment.findOne.mockResolvedValue(mockSlot);
//   handleFileUpload.mockResolvedValue("http://cloud/selfie.jpg");

//   const { req, res } = mockReqRes(validBody, { selfie: mockSelfie });
//   await nurseSlotController.forceCheckin(req, res);

//   expect(res.status).toHaveBeenCalledWith(200);
//   expect(res.json).toHaveBeenCalledWith(
//     expect.objectContaining({
//       message: "Force checkin successful.",
//       selfieUrl: "http://cloud/selfie.jpg",
//     })
//   );
//   expect(mockSlot.save).toHaveBeenCalled();
//   expect(mockDate.isCheckInCompleted).toBe(true);
//   expect(mockDate.isForceCheckin).toBe(true);
//   expect(mockDate.selfie).toBe("http://cloud/selfie.jpg");
// });


  test("should return 500 on unexpected error", async () => {
    SlotAssignment.findOne.mockRejectedValue(new Error("DB error"));
    const { req, res } = mockReqRes(validBody, { selfie: mockSelfie });

    await nurseSlotController.forceCheckin(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: "Internal Server Error" });
  });
});
