
const request = require("supertest");
const app = require("../server");

describe("StockEasy API Tests", () => {
    test("GET / should return 200", async () => {
        const response = await request(app).get("/");

        expect(response.statusCode).toBe(200);
        expect(response.text).toBe("Welcome to StockEasy Inventory API");
    });

    const protectedRoutes = [
        // Products
        ["GET", "/api/products"],
        ["POST", "/api/products"],
        ["GET", "/api/products/invalid-id"],
        ["PUT", "/api/products/invalid-id"],
        ["DELETE", "/api/products/invalid-id"],

        // Suppliers
        ["GET", "/api/suppliers"],
        ["POST", "/api/suppliers"],
        ["GET", "/api/suppliers/invalid-id"],
        ["PUT", "/api/suppliers/invalid-id"],
        ["DELETE", "/api/suppliers/invalid-id"],

        // Categories
        ["GET", "/api/categories"],
        ["POST", "/api/categories"],
        ["GET", "/api/categories/invalid-id"],
        ["PUT", "/api/categories/invalid-id"],
        ["DELETE", "/api/categories/invalid-id"],

        // Inventory Transactions
        ["GET", "/api/inventory-transactions"],
        ["POST", "/api/inventory-transactions"],
        ["GET", "/api/inventory-transactions/invalid-id"],
        ["PUT", "/api/inventory-transactions/invalid-id"],
        ["DELETE", "/api/inventory-transactions/invalid-id"],
    ];

    test.each(protectedRoutes)(
        "%s %s should require authentication",
        async (method, path) => {
            const response = await request(app)
            [method.toLowerCase()](path)
                .send(["POST", "PUT"].includes(method) ? {} : undefined);

            expect(response.statusCode).toBe(401);
        }
    );

    test("Google authentication failure route should return 401", async () => {
        const response = await request(app).get("/auth/failed");

        expect(response.statusCode).toBe(401);
    });
});
