const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const User = require("../../../Models/UserModel");
const userController = require("../../../UserApplication/Controllers/userController");
const validation = require('../../../middlewares/validation')

jest.mock("../../../Models/UserModel");
const app = createTestApp();
app.use((req, res, next) => {
    req.userId = "mockUserId";
    next();
});
app.post("/profile", userController.createProfile);
describe("POST /profile", () => {
    test("should return 404 if user is not found", async () => {
        User.findById.mockResolvedValue(null);

        const response = await request(app).post("/profile").send({
            fullName: "sravani",
            emergencyContactNumber: "9876543210",
            aadharCardPanCard: "123456789012",
            address: "Hyderabad",
            email: "sravani@example.com",
        });

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe("User not found");
    });

    test("should return 400 if validation fails", async () => {
        User.findById.mockResolvedValue({});
        const response = await request(app).post("/profile").send({
                fullName: "",
                emergencyContactNumber: "98765",
                aadharCardPanCard: "abc",
                address: "",
                email: "sravani@gmail.com",
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBeDefined();
    });

    test("should create profile successfully", async () => {
        const mockSave = jest.fn().mockResolvedValue(true);

        User.findById.mockResolvedValue({
            _id: "mockUserId",
            save: mockSave,
            profile: {},
        });


        const response = await request(app).post("/profile").send({
                fullName: "Sravani Voggu",
                emergencyContactNumber: "9876543210",
                aadharCardPanCard: "234567890121",
                address: "Hitech City, Hyderabad, Telangana",
                email: "sravani@example.com",
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe("Your Details Are Submitted");
        expect(mockSave).toHaveBeenCalled();
    });

});
