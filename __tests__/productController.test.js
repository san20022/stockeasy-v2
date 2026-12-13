
const Product = require("../models/Product");
const {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
} = require("../controllers/productController");

jest.mock("../models/Product", () => {
    const mockSave = jest.fn();

    const MockProduct = jest.fn(() => ({
        save: mockSave,
    }));

    MockProduct.find = jest.fn();
    MockProduct.findById = jest.fn();
    MockProduct.findByIdAndUpdate = jest.fn();
    MockProduct.findByIdAndDelete = jest.fn();
    MockProduct.mockSave = mockSave;

    return MockProduct;
});

const validId = "507f1f77bcf86cd799439011";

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

describe("Product Controller Tests", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("getAllProducts should return all products", async () => {
        const products = [{ name: "Keyboard" }, { name: "Mouse" }];
        Product.find.mockResolvedValue(products);

        const req = mockRequest();
        const res = mockResponse();

        await getAllProducts(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(products);
    });

    test("getAllProducts should handle database errors", async () => {
        Product.find.mockRejectedValue(new Error("Database error"));

        const req = mockRequest();
        const res = mockResponse();

        await getAllProducts(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({
            message: "Internal server error while retrieving products",
        });
    });

    test("getProductById should return a product", async () => {
        const product = { name: "Keyboard" };
        Product.findById.mockResolvedValue(product);

        const req = mockRequest({ id: validId });
        const res = mockResponse();

        await getProductById(req, res);

        expect(Product.findById).toHaveBeenCalledWith(validId);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(product);
    });

    test("getProductById should return 404 when product does not exist", async () => {
        Product.findById.mockResolvedValue(null);

        const req = mockRequest({ id: validId });
        const res = mockResponse();

        await getProductById(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({
            message: "Product not found",
        });
    });

    test("getProductById should reject invalid IDs", async () => {
        const req = mockRequest({ id: "invalid" });
        const res = mockResponse();

        await getProductById(req, res);

        expect(Product.findById).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({
            message: "Invalid product ID",
        });
    });

    test("createProduct should create a product", async () => {
        const productData = { name: "Keyboard", quantity: 10 };
        const savedProduct = { _id: validId, ...productData };

        Product.mockSave.mockResolvedValue(savedProduct);

        const req = mockRequest({}, productData);
        const res = mockResponse();

        await createProduct(req, res);

        expect(Product).toHaveBeenCalledWith(productData);
        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith(savedProduct);
    });

    test("createProduct should handle validation errors", async () => {
        const validationError = new Error("Validation failed");
        validationError.name = "ValidationError";

        Product.mockSave.mockRejectedValue(validationError);

        const req = mockRequest({}, {});
        const res = mockResponse();

        await createProduct(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({
            message: "Invalid product data: creating product",
        });
    });

    test("createProduct should return 409 for duplicate SKU", async () => {
        const duplicateError = new Error("Duplicate SKU");
        duplicateError.code = 11000;

        Product.mockSave.mockRejectedValue(duplicateError);

        const req = mockRequest({}, { SKU: "SKU-001" });
        const res = mockResponse();

        await createProduct(req, res);

        expect(res.status).toHaveBeenCalledWith(409);
        expect(res.json).toHaveBeenCalledWith({
            message: "A product with this SKU already exists",
        });
    });

    test("createProduct should handle unexpected database errors", async () => {
        Product.mockSave.mockRejectedValue(new Error("Database error"));

        const req = mockRequest({}, {});
        const res = mockResponse();

        await createProduct(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });

    test("updateProduct should update a product", async () => {
        const updatedProduct = {
            _id: validId,
            name: "Updated Keyboard",
        };

        Product.findByIdAndUpdate.mockResolvedValue(updatedProduct);

        const req = mockRequest(
            { id: validId },
            { name: "Updated Keyboard" }
        );
        const res = mockResponse();

        await updateProduct(req, res);

        expect(Product.findByIdAndUpdate).toHaveBeenCalledWith(
            validId,
            { name: "Updated Keyboard" },
            { new: true, runValidators: true }
        );
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(updatedProduct);
    });

    test("updateProduct should return 404 when product does not exist", async () => {
        Product.findByIdAndUpdate.mockResolvedValue(null);

        const req = mockRequest({ id: validId }, {});
        const res = mockResponse();

        await updateProduct(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({
            message: "Product not found",
        });
    });

    test("updateProduct should reject invalid IDs", async () => {
        const req = mockRequest({ id: "invalid" }, {});
        const res = mockResponse();

        await updateProduct(req, res);

        expect(Product.findByIdAndUpdate).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });

    test("updateProduct should handle validation errors", async () => {
        const validationError = new Error("Validation failed");
        validationError.name = "ValidationError";

        Product.findByIdAndUpdate.mockRejectedValue(validationError);

        const req = mockRequest({ id: validId }, {});
        const res = mockResponse();

        await updateProduct(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    test("deleteProduct should delete a product", async () => {
        Product.findByIdAndDelete.mockResolvedValue({
            _id: validId,
        });

        const req = mockRequest({ id: validId });
        const res = mockResponse();

        await deleteProduct(req, res);

        expect(Product.findByIdAndDelete).toHaveBeenCalledWith(validId);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            message: "Product deleted successfully",
        });
    });

    test("deleteProduct should return 404 when product does not exist", async () => {
        Product.findByIdAndDelete.mockResolvedValue(null);

        const req = mockRequest({ id: validId });
        const res = mockResponse();

        await deleteProduct(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({
            message: "Product not found",
        });
    });

    test("deleteProduct should reject invalid IDs", async () => {
        const req = mockRequest({ id: "invalid" });
        const res = mockResponse();

        await deleteProduct(req, res);

        expect(Product.findByIdAndDelete).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });

    test("deleteProduct should handle database errors", async () => {
        Product.findByIdAndDelete.mockRejectedValue(
            new Error("Database error")
        );

        const req = mockRequest({ id: validId });
        const res = mockResponse();

        await deleteProduct(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });
});
