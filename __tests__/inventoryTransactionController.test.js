
const mongoose = require("mongoose");
const InventoryTransaction = require("../models/InventoryTransaction");
const Product = require("../models/Product");

jest.mock("mongoose", () => ({
    isValidObjectId: jest.fn(),
    startSession: jest.fn(),
}));

jest.mock("../models/InventoryTransaction", () => {
    const MockTransaction = jest.fn(() => ({
        save: jest.fn(),
    }));

    MockTransaction.find = jest.fn();
    MockTransaction.findById = jest.fn();
    MockTransaction.findOne = jest.fn();
    MockTransaction.findByIdAndDelete = jest.fn();

    return MockTransaction;
});

jest.mock("../models/Product", () => ({
    findById: jest.fn(),
}));

const {
    getAllTransactions,
    getTransactionById,
    createTransaction,
    updateTransaction,
    deleteTransaction,
} = require("../controllers/inventoryTransactionController");

const mockRequest = (params = {}, body = {}) => ({
    params,
    body,
});

const mockResponse = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
};

const createSession = () => {
    const session = {
        withTransaction: jest.fn(async (callback) => callback()),
        endSession: jest.fn().mockResolvedValue(undefined),
    };

    mongoose.startSession.mockResolvedValue(session);
    return session;
};

const createQuery = (value) => {
    const query = {
        populate: jest.fn().mockReturnThis(),
        session: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
    };

    query.then = (resolve, reject) =>
        Promise.resolve(value).then(resolve, reject);

    return query;
};

describe("Inventory Transaction Controller Tests", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mongoose.isValidObjectId.mockReturnValue(true);
    });

    test("updateTransaction should update the latest transaction and inventory", async () => {
        const transaction = {
            _id: { toString: () => "456" },
            productId: "123",
            previousQuantity: 20,
            type: "addition",
            quantity: 10,
            save: jest.fn().mockResolvedValue(true),
        };

        const product = {
            quantity: 30,
            save: jest.fn().mockResolvedValue(true),
        };

        InventoryTransaction.findById.mockReturnValue({
            session: jest.fn().mockResolvedValue(transaction),
        });

        InventoryTransaction.findOne.mockReturnValue({
            sort: jest.fn().mockReturnValue({
                session: jest.fn().mockResolvedValue(transaction),
            }),
        });

        Product.findById.mockReturnValue({
            session: jest.fn().mockResolvedValue(product),
        });

        createSession();

        const req = mockRequest({ id: "456" }, {
            type: "addition",
            quantity: 15,
            notes: "Updated stock",
        });
        const res = mockResponse();

        await updateTransaction(req, res);

        expect(product.quantity).toBe(35);
        expect(product.save).toHaveBeenCalled();
        expect(transaction.quantity).toBe(15);
        expect(transaction.save).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(200);
    });

    test("updateTransaction should reject an older transaction", async () => {
        const transaction = {
            _id: { toString: () => "456" },
            productId: "123",
        };

        const latestTransaction = {
            _id: { toString: () => "789" },
        };

        InventoryTransaction.findById.mockReturnValue({
            session: jest.fn().mockResolvedValue(transaction),
        });

        InventoryTransaction.findOne.mockReturnValue({
            sort: jest.fn().mockReturnValue({
                session: jest.fn().mockResolvedValue(latestTransaction),
            }),
        });

        createSession();

        const req = mockRequest({ id: "456" }, {
            type: "addition",
            quantity: 10,
        });
        const res = mockResponse();

        await updateTransaction(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(Product.findById).not.toHaveBeenCalled();
    });

    test("deleteTransaction should restore product quantity", async () => {
        const transaction = {
            _id: { toString: () => "456" },
            productId: "123",
            previousQuantity: 20,
        };

        const product = {
            quantity: 35,
            save: jest.fn().mockResolvedValue(true),
        };

        InventoryTransaction.findById.mockReturnValue({
            session: jest.fn().mockResolvedValue(transaction),
        });

        InventoryTransaction.findOne.mockReturnValue({
            sort: jest.fn().mockReturnValue({
                session: jest.fn().mockResolvedValue(transaction),
            }),
        });

        Product.findById.mockReturnValue({
            session: jest.fn().mockResolvedValue(product),
        });

        InventoryTransaction.findByIdAndDelete.mockResolvedValue(transaction);

        createSession();

        const req = mockRequest({ id: "456" });
        const res = mockResponse();

        await deleteTransaction(req, res);

        expect(product.quantity).toBe(20);
        expect(product.save).toHaveBeenCalled();
        expect(InventoryTransaction.findByIdAndDelete).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(200);
    });

    test("deleteTransaction should reject an older transaction", async () => {
        const transaction = {
            _id: { toString: () => "456" },
            productId: "123",
        };

        const latestTransaction = {
            _id: { toString: () => "789" },
        };

        InventoryTransaction.findById.mockReturnValue({
            session: jest.fn().mockResolvedValue(transaction),
        });

        InventoryTransaction.findOne.mockReturnValue({
            sort: jest.fn().mockReturnValue({
                session: jest.fn().mockResolvedValue(latestTransaction),
            }),
        });

        createSession();

        const req = mockRequest({ id: "456" });
        const res = mockResponse();

        await deleteTransaction(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(Product.findById).not.toHaveBeenCalled();
        expect(InventoryTransaction.findByIdAndDelete).not.toHaveBeenCalled();
    });

    test("getAllTransactions should return all transactions", async () => {
        const transactions = [{ type: "addition", quantity: 10 }];
        InventoryTransaction.find.mockReturnValue(
            createQuery(transactions)
        );

        const req = mockRequest();
        const res = mockResponse();

        await getAllTransactions(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(transactions);
    });

    test("getAllTransactions should handle database errors", async () => {
        InventoryTransaction.find.mockReturnValue({
            populate: jest.fn().mockRejectedValue(
                new Error("Database error")
            ),
        });

        const req = mockRequest();
        const res = mockResponse();

        await getAllTransactions(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });

    test("getTransactionById should return a transaction", async () => {
        const transaction = { type: "addition", quantity: 10 };
        InventoryTransaction.findById.mockReturnValue(
            createQuery(transaction)
        );

        const req = mockRequest({ id: "123" });
        const res = mockResponse();

        await getTransactionById(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(transaction);
    });

    test("getTransactionById should reject invalid IDs", async () => {
        mongoose.isValidObjectId.mockReturnValue(false);

        const req = mockRequest({ id: "invalid" });
        const res = mockResponse();

        await getTransactionById(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(InventoryTransaction.findById).not.toHaveBeenCalled();
    });

    test("getTransactionById should return 404 when transaction does not exist", async () => {
        InventoryTransaction.findById.mockReturnValue(
            createQuery(null)
        );

        const req = mockRequest({ id: "123" });
        const res = mockResponse();

        await getTransactionById(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    test("createTransaction should reject invalid transaction data", async () => {
        createSession();
        mongoose.isValidObjectId.mockReturnValue(false);

        const req = mockRequest({}, {
            productId: "invalid",
            type: "addition",
            quantity: 10,
        });
        const res = mockResponse();

        await createTransaction(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    test("createTransaction should create an addition", async () => {
        const product = {
            quantity: 20,
            save: jest.fn().mockResolvedValue(true),
        };

        const savedTransaction = { _id: "456", type: "addition" };

        Product.findById.mockReturnValue({
            session: jest.fn().mockResolvedValue(product),
        });

        InventoryTransaction.mockImplementation(() => ({
            save: jest.fn().mockResolvedValue(savedTransaction),
        }));

        createSession();

        const req = mockRequest({}, {
            productId: "123",
            type: "addition",
            quantity: 10,
        });
        const res = mockResponse();

        await createTransaction(req, res);

        expect(product.quantity).toBe(30);
        expect(product.save).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(201);
    });

    test("createTransaction should reject insufficient inventory", async () => {
        const product = {
            quantity: 5,
            save: jest.fn(),
        };

        Product.findById.mockReturnValue({
            session: jest.fn().mockResolvedValue(product),
        });

        createSession();

        const req = mockRequest({}, {
            productId: "123",
            type: "removal",
            quantity: 10,
        });
        const res = mockResponse();

        await createTransaction(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(product.save).not.toHaveBeenCalled();
    });

    test("createTransaction should return 404 when product does not exist", async () => {
        Product.findById.mockReturnValue({
            session: jest.fn().mockResolvedValue(null),
        });

        createSession();

        const req = mockRequest({}, {
            productId: "123",
            type: "addition",
            quantity: 10,
        });
        const res = mockResponse();

        await createTransaction(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    test("updateTransaction should reject invalid IDs", async () => {
        createSession();
        mongoose.isValidObjectId.mockReturnValue(false);

        const req = mockRequest({ id: "invalid" }, {
            type: "addition",
            quantity: 10,
        });
        const res = mockResponse();

        await updateTransaction(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    test("updateTransaction should reject invalid quantities", async () => {
        createSession();

        const req = mockRequest({ id: "123" }, {
            type: "addition",
            quantity: 0,
        });
        const res = mockResponse();

        await updateTransaction(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    test("updateTransaction should return 404 when transaction does not exist", async () => {
        InventoryTransaction.findById.mockReturnValue({
            session: jest.fn().mockResolvedValue(null),
        });

        createSession();

        const req = mockRequest({ id: "123" }, {
            type: "addition",
            quantity: 10,
        });
        const res = mockResponse();

        await updateTransaction(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    test("deleteTransaction should reject invalid IDs", async () => {
        createSession();
        mongoose.isValidObjectId.mockReturnValue(false);

        const req = mockRequest({ id: "invalid" });
        const res = mockResponse();

        await deleteTransaction(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    test("deleteTransaction should return 404 when transaction does not exist", async () => {
        InventoryTransaction.findById.mockReturnValue({
            session: jest.fn().mockResolvedValue(null),
        });

        createSession();

        const req = mockRequest({ id: "123" });
        const res = mockResponse();

        await deleteTransaction(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });
});
