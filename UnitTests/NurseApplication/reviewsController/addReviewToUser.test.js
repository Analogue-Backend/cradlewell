const request = require("supertest");
const { createTestApp } = require("../../setUpTestApp");
const SlotAssignment = require("../../../Models/SlotAssignmentModel");
const user = require("../../../Models/UserModel");
const reviewsController = require("../../../NurseApplication/Controllers/reviewsController")

jest.mock("../../../Models/SlotAssignmentModel");
jest.mock("../../../Models/UserModel");

describe("POST /add-ReviewToUser", () => {
    let app;
    beforeAll(() => {
        app = createTestApp();
        app.post("/add-ReviewToUser", reviewsController.addReviewToUser);
    });
    beforeEach(() => {
        jest.clearAllMocks();
    });
    test("should return 400 if required fields are missing", async () => {
        const res = await request(app).post("/add-ReviewToUser")
            .send({ subscriptionId: "689c2b772e557f3ccf4e9165", dateId: "689c2b772e557f3ccf4e9165" })

        expect(res.status).toBe(400);
        expect(res.body.message).toBe("Missing required fields.")
    });

    test("should return 404 if slot not found", async () => {
        SlotAssignment.findOne = jest.fn().mockReturnValue({
            populate: jest.fn().mockResolvedValue(null)
        });

        const res = await request(app)
            .post("/add-ReviewToUser")
            .send({ subscriptionId: "689c2b772e557f3ccf4e9165", dateId: "689c2b772e557f3ccf4e9165", reviewText: "Great!" });

        expect(res.status).toBe(404);
        expect(res.body.message).toBe("Slot not found.");
    });

    test("should return 404 if date not found", async () => {
        SlotAssignment.findOne = jest.fn().mockReturnValue({
            populate: jest.fn().mockResolvedValue({
                userId: "689c2b772e557f3ccf4e9165",
                dates: {
                    id: jest.fn().mockReturnValue(null),
                },
            }),
        });

        const res = await request(app)
            .post("/add-ReviewToUser")
            .send({ subscriptionId: "689c2b772e557f3ccf4e9165", dateId: "689c2b772e557f3ccf4e9165", reviewText: "Great!" });

        expect(res.status).toBe(404);
        expect(res.body.message).toBe("Date not found.");
    });

    test("should return 400 if review already exists", async () => {
        SlotAssignment.findOne = jest.fn().mockReturnValue({
            populate: jest.fn().mockResolvedValue({
                userId: "689c2b772e557f3ccf4e9165",
                dates: {
                    id: jest.fn().mockReturnValue({ review: "Already exists" }),
                },
            }),
        });

        const res = await request(app)
            .post("/add-ReviewToUser")
            .send({ subscriptionId: "689c2b772e557f3ccf4e9165", dateId: "689c2b772e557f3ccf4e9165", reviewText: "Great!" });

        expect(res.status).toBe(400);
        expect(res.body.message).toBe("Review already exists for this date.");
    });

    test("should return 404 if user not found", async () => {
        SlotAssignment.findOne = jest.fn().mockReturnValue({
            populate: jest.fn().mockResolvedValue({
                userId: "689c2b772e557f3ccf4e9165",
                dates: {
                    id: jest.fn().mockReturnValue({ review: null }),
                },
            }),
        });

        user.findById.mockResolvedValue(null);

        const res = await request(app)
            .post("/add-ReviewToUser")
            .send({ subscriptionId: "689c2b772e557f3ccf4e9165", dateId: "689c2b772e557f3ccf4e9165", reviewText: "Great!" });

        expect(res.status).toBe(404);
        expect(res.body.message).toBe("User not found.");
    });

    test("should successfully add review", async () => {
        const mockUser = {
            nurseReviews: [],
            save: jest.fn().mockResolvedValue(true),
        };

          SlotAssignment.findOne = jest.fn().mockReturnValue({
            populate: jest.fn().mockResolvedValue({
                userId: "689c2b772e557f3ccf4e9165",
            dates: {
                id: jest.fn().mockReturnValue({ review: null }),
            },
        }),
    });

        user.findById.mockResolvedValue(mockUser);

        const res = await request(app)
            .post("/add-ReviewToUser")
            .send({ subscriptionId: "689c2b772e557f3ccf4e9165", dateId: "689c2b772e557f3ccf4e9165", reviewText: "Great!" });

        expect(res.status).toBe(200);
        expect(res.body.message).toBe("You are successfully submitted!");
        expect(mockUser.nurseReviews.length).toBe(1);
        expect(mockUser.save).toHaveBeenCalled();
    });
    test("should return 500 if an internal error occurs", async () => {

        SlotAssignment.findOne.mockImplementation(() => {
            throw new Error("Database failure");
        });

        const res = await request(app)
            .post("/add-ReviewToUser")
            .send({
                subscriptionId: "689c2b772e557f3ccf4e9165",
                dateId: "689c2b772e557f3ccf4e9165",
                reviewText: "Great service"
            });

        expect(res.status).toBe(500);
        expect(res.body).toEqual({ message: "Internal server error." });
    });


})

