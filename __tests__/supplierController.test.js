
const Supplier = require("../models/Supplier");
const {
    getAllSuppliers,
    getSupplierById,
    createSupplier,
    updateSupplier,
    deleteSupplier,
} = require("../controllers/supplierController");

jest.mock("../models/Supplier", () => {
    const mockSave = jest.fn();

    const MockSupplier = jest.fn(() => ({
        save: mockSave,
    }));

    MockSupplier.find = jest.fn();
    MockSupplier.findById = jest.fn();
    MockSupplier.findByIdAndUpdate = jest.fn();
    MockSupplier.findByIdAndDelete = jest.fn();
    MockSupplier.mockSave = mockSave;

    return MockSupplier;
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

describe("Supplier Controller Tests", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("getAllSuppliers should return all suppliers", async () => {
        const suppliers = [{ name: "ABC Supplies" }, { name: "XYZ Company" }];
        Supplier.find.mockResolvedValue(suppliers);

        const req = mockRequest();
        const res = mockResponse();

        await getAllSuppliers(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(suppliers);
    });

    test("getAllSuppliers should handle database errors", async () => {
        Supplier.find.mockRejectedValue(new Error("Database error"));

        const req = mockRequest();
        const res = mockResponse();

        await getAllSuppliers(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({
            message: "Internal server error while retrieving suppliers",
        });
    });

    test("getSupplierById should return a supplier", async () => {
        const supplier = { name: "ABC Supplies" };
        Supplier.findById.mockResolvedValue(supplier);

        const req = mockRequest({ id: validId });
        const res = mockResponse();

        await getSupplierById(req, res);

        expect(Supplier.findById).toHaveBeenCalledWith(validId);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(supplier);
    });

    test("getSupplierById should return 404 when supplier does not exist", async () => {
        Supplier.findById.mockResolvedValue(null);

        const req = mockRequest({ id: validId });
        const res = mockResponse();

        await getSupplierById(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({
            message: "Supplier not found",
        });
    });

    test("getSupplierById should reject invalid IDs", async () => {
        const req = mockRequest({ id: "invalid" });
        const res = mockResponse();

        await getSupplierById(req, res);

        expect(Supplier.findById).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({
            message: "Invalid supplier ID",
        });
    });

    test("createSupplier should create a supplier", async () => {
        const supplierData = {
            name: "ABC Supplies",
            email: "contact@abc.com",
        };
        const savedSupplier = { _id: validId, ...supplierData };

        Supplier.mockSave.mockResolvedValue(savedSupplier);

        const req = mockRequest({}, supplierData);
        const res = mockResponse();

        await createSupplier(req, res);

        expect(Supplier).toHaveBeenCalledWith(supplierData);
        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith(savedSupplier);
    });

    test("createSupplier should handle validation errors", async () => {
        const validationError = new Error("Validation failed");
        validationError.name = "ValidationError";

        Supplier.mockSave.mockRejectedValue(validationError);

        const req = mockRequest({}, {});
        const res = mockResponse();

        await createSupplier(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({
            message: "Invalid supplier data: creating supplier",
        });
    });

    test("createSupplier should handle unexpected database errors", async () => {
        Supplier.mockSave.mockRejectedValue(new Error("Database error"));

        const req = mockRequest({}, {});
        const res = mockResponse();

        await createSupplier(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });

    test("updateSupplier should update a supplier", async () => {
        const updatedSupplier = {
            _id: validId,
            name: "Updated Supplies",
        };
        Supplier.findByIdAndUpdate.mockResolvedValue(updatedSupplier);

        const req = mockRequest(
            { id: validId },
            { name: "Updated Supplies" }
        );
        const res = mockResponse();

        await updateSupplier(req, res);

        expect(Supplier.findByIdAndUpdate).toHaveBeenCalledWith(
            validId,
            { name: "Updated Supplies" },
            { new: true, runValidators: true }
        );
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(updatedSupplier);
    });

    test("updateSupplier should return 404 when supplier does not exist", async () => {
        Supplier.findByIdAndUpdate.mockResolvedValue(null);

        const req = mockRequest({ id: validId }, {});
        const res = mockResponse();

        await updateSupplier(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({
            message: "Supplier not found",
        });
    });

    test("updateSupplier should reject invalid IDs", async () => {
        const req = mockRequest({ id: "invalid" }, {});
        const res = mockResponse();

        await updateSupplier(req, res);

        expect(Supplier.findByIdAndUpdate).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });

    test("updateSupplier should handle validation errors", async () => {
        const validationError = new Error("Validation failed");
        validationError.name = "ValidationError";

        Supplier.findByIdAndUpdate.mockRejectedValue(validationError);

        const req = mockRequest({ id: validId }, {});
        const res = mockResponse();

        await updateSupplier(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    test("deleteSupplier should delete a supplier", async () => {
        Supplier.findByIdAndDelete.mockResolvedValue({
            _id: validId,
        });

        const req = mockRequest({ id: validId });
        const res = mockResponse();

        await deleteSupplier(req, res);

        expect(Supplier.findByIdAndDelete).toHaveBeenCalledWith(validId);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            message: "Supplier deleted successfully",
        });
    });

    test("deleteSupplier should return 404 when supplier does not exist", async () => {
        Supplier.findByIdAndDelete.mockResolvedValue(null);

        const req = mockRequest({ id: validId });
        const res = mockResponse();

        await deleteSupplier(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({
            message: "Supplier not found",
        });
    });

    test("deleteSupplier should reject invalid IDs", async () => {
        const req = mockRequest({ id: "invalid" });
        const res = mockResponse();

        await deleteSupplier(req, res);

        expect(Supplier.findByIdAndDelete).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });

    test("deleteSupplier should handle database errors", async () => {
        Supplier.findByIdAndDelete.mockRejectedValue(
            new Error("Database error")
        );

        const req = mockRequest({ id: validId });
        const res = mockResponse();

        await deleteSupplier(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });
});
