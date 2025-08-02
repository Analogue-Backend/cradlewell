const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const User = require("../../../Models/UserModel");
const userController = require("../../../UserApplication/Controllers/userController");

jest.mock("../../../Models/UserModel");
const app = createTestApp();
app.post("/profile", userController.createProfile);
describe("POST /profile", () => {
    test("should return 404 if user is not found", async () => {
        User.findById.mockResolvedValue(null);

        const response = await request(app)
            .post("/profile")
            .set("Authorization", "BearerToken")
            .send({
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

        const response = await request(app)
            .post("/profile")
            .set("Authorization", "BearerToken")
            .send({
                fullName: "",
                emergencyContactNumber: "98765",
                aadharCardPanCard: "abc",
                address: "",
                email: "invalid-email",
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBeDefined();
    });

    test("should create profile successfully", async () => {
        const mockSave = jest.fn().mockResolvedValue(true);

        User.findById.mockResolvedValue({
            save: mockSave,
            profile: {},
        });

        const response = await request(app)
            .post("/profile")
            .set("Authorization", "BearerToken")
            .send({
                fullName: "sravani",
                emergencyContactNumber: "9876543210",
                aadharCardPanCard: "123456789012",
                address: "Hyderabad",
                email: "sravani@example.com",
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe("Your Details Are Submitted");
        expect(mockSave).toHaveBeenCalled();
    });
});
