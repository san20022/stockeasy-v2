
require("dotenv").config();

const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../server");

describe("StockEasy API", () => {
    beforeAll(async () => {
        await mongoose.connect(process.env.MONGODB_TEST_URI);
    });

    afterAll(async () => {
        await mongoose.disconnect();
    });

    test("GET / should return a welcome message", async () => {
        const response = await request(app).get("/");

        expect(response.statusCode).toBe(200);
        expect(response.text).toBe("Welcome to StockEasy Inventory API");
    });

    test("should connect to the test database", () => {
        expect(mongoose.connection.readyState).toBe(1);
        expect(mongoose.connection.name).toBe("stockeasy_test");
    });
});
