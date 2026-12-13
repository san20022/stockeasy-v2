
const mongoose = require("mongoose");
const Category = require("../models/Category");

const {
    getAllCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory,
} = require("../controllers/categoryController");

jest.mock("../models/Category");

describe("Category Controller Tests", () => {
    let req;
    let res;

    const validId = "507f1f77bcf86cd799439011";

    beforeEach(() => {
        jest.clearAllMocks();

        req = {
            params: { id: validId },
            body: { name: "Electronics" },
        };

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        };
    });

    describe("getAllCategories", () => {
        it("should return all categories", async () => {
            const categories = [{ name: "Electronics" }];
            Category.find.mockResolvedValue(categories);

            await getAllCategories(req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(categories);
        });

        it("should handle database errors", async () => {
            Category.find.mockRejectedValue(new Error("Database error"));

            await getAllCategories(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
            expect(res.json).toHaveBeenCalledWith({
                message: "Internal server error while retrieving categories",
            });
        });
    });

    describe("getCategoryById", () => {
        it("should return a category", async () => {
            const category = { _id: validId, name: "Electronics" };
            Category.findById.mockResolvedValue(category);

            await getCategoryById(req, res);

            expect(Category.findById).toHaveBeenCalledWith(validId);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(category);
        });

        it("should return 404 when category does not exist", async () => {
            Category.findById.mockResolvedValue(null);

            await getCategoryById(req, res);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({
                message: "Category not found",
            });
        });

        it("should reject invalid IDs", async () => {
            req.params.id = "invalid-id";

            await getCategoryById(req, res);

            expect(Category.findById).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                message: "Invalid category ID",
            });
        });

        it("should handle unexpected database errors", async () => {
            Category.findById.mockRejectedValue(new Error("Database error"));

            await getCategoryById(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });

    describe("createCategory", () => {
        it("should create a category", async () => {
            const savedCategory = { _id: validId, name: "Electronics" };

            const save = jest.fn().mockResolvedValue(savedCategory);
            Category.mockImplementation(() => ({ save }));

            await createCategory(req, res);

            expect(save).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith(savedCategory);
        });

        it("should handle validation errors", async () => {
            const validationError = new Error("Validation failed");
            validationError.name = "ValidationError";

            const save = jest.fn().mockRejectedValue(validationError);
            Category.mockImplementation(() => ({ save }));

            await createCategory(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                message: "Invalid category data: creating category",
            });
        });

        it("should return 409 for duplicate category names", async () => {
            const duplicateError = new Error("Duplicate key");
            duplicateError.code = 11000;

            const save = jest.fn().mockRejectedValue(duplicateError);
            Category.mockImplementation(() => ({ save }));

            await createCategory(req, res);

            expect(res.status).toHaveBeenCalledWith(409);
            expect(res.json).toHaveBeenCalledWith({
                message: "A category with this name already exists",
            });
        });

        it("should handle unexpected database errors", async () => {
            const save = jest.fn().mockRejectedValue(new Error("Database error"));
            Category.mockImplementation(() => ({ save }));

            await createCategory(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });

    describe("updateCategory", () => {
        it("should update a category", async () => {
            const updatedCategory = {
                _id: validId,
                name: "Updated Electronics",
            };

            Category.findByIdAndUpdate.mockResolvedValue(updatedCategory);

            await updateCategory(req, res);

            expect(Category.findByIdAndUpdate).toHaveBeenCalledWith(
                validId,
                req.body,
                { new: true, runValidators: true }
            );
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(updatedCategory);
        });

        it("should return 404 when category does not exist", async () => {
            Category.findByIdAndUpdate.mockResolvedValue(null);

            await updateCategory(req, res);

            expect(res.status).toHaveBeenCalledWith(404);
        });

        it("should reject invalid IDs", async () => {
            req.params.id = "invalid-id";

            await updateCategory(req, res);

            expect(Category.findByIdAndUpdate).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it("should handle validation errors", async () => {
            const validationError = new Error("Validation failed");
            validationError.name = "ValidationError";

            Category.findByIdAndUpdate.mockRejectedValue(validationError);

            await updateCategory(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it("should handle unexpected database errors", async () => {
            Category.findByIdAndUpdate.mockRejectedValue(
                new Error("Database error")
            );

            await updateCategory(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });

    describe("deleteCategory", () => {
        it("should delete a category", async () => {
            const category = { _id: validId, name: "Electronics" };
            Category.findByIdAndDelete.mockResolvedValue(category);

            await deleteCategory(req, res);

            expect(Category.findByIdAndDelete).toHaveBeenCalledWith(validId);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                message: "Category deleted successfully",
            });
        });

        it("should return 404 when category does not exist", async () => {
            Category.findByIdAndDelete.mockResolvedValue(null);

            await deleteCategory(req, res);

            expect(res.status).toHaveBeenCalledWith(404);
        });

        it("should reject invalid IDs", async () => {
            req.params.id = "invalid-id";

            await deleteCategory(req, res);

            expect(Category.findByIdAndDelete).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it("should handle unexpected database errors", async () => {
            Category.findByIdAndDelete.mockRejectedValue(
                new Error("Database error")
            );

            await deleteCategory(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });
});
