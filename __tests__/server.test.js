
const request = require("supertest");
const app = require("../server");

describe("StockEasy API Tests", () => {
    test("GET / should return 200", async () => {
        const response = await request(app).get("/");

        expect(response.statusCode).toBe(200);
        expect(response.text).toBe("Welcome to StockEasy Inventory API");
    });

    test("Products should require authentication", async () => {
        const response = await request(app).get("/api/products");

        expect(response.statusCode).toBe(401);
    });

    test("Suppliers should require authentication", async () => {
        const response = await request(app).get("/api/suppliers");

        expect(response.statusCode).toBe(401);
    });

    test("Categories should require authentication", async () => {
        const response = await request(app).get("/api/categories");

        expect(response.statusCode).toBe(401);
    });

    test("Inventory transactions should require authentication", async () => {
        const response = await request(app).get("/api/inventory-transactions");

        expect(response.statusCode).toBe(401);
    });

    test("Google authentication failure route should return 401", async () => {
        const response = await request(app).get("/auth/failed");

        expect(response.statusCode).toBe(401);
    });
});
