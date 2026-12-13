
const mongoose = require("mongoose");
const Category = require("../models/Category");

const handleError = (res, error, operation) => {
    if (error.code === 11000) {
        return res.status(409).json({
            message: "A category with this name already exists",
        });
    }

    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {
        return res.status(400).json({
            message: `Invalid category data: ${operation}`,
        });
    }

    return res.status(500).json({
        message: `Internal server error while ${operation}`,
    });
};

// Get all categories
const getAllCategories = async (req, res) => {
    try {
        const categories = await Category.find();
        return res.status(200).json(categories);
    } catch (error) {
        return handleError(res, error, "retrieving categories");
    }
};

// Get category by ID
const getCategoryById = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid category ID",
        });
    }

    try {
        const category = await Category.findById(req.params.id);

        if (!category) {
            return res.status(404).json({
                message: "Category not found",
            });
        }

        return res.status(200).json(category);
    } catch (error) {
        return handleError(res, error, "retrieving category");
    }
};

// Create category
const createCategory = async (req, res) => {
    try {
        const category = new Category(req.body);
        const savedCategory = await category.save();

        return res.status(201).json(savedCategory);
    } catch (error) {
        return handleError(res, error, "creating category");
    }
};

// Update category
const updateCategory = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid category ID",
        });
    }

    try {
        const category = await Category.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!category) {
            return res.status(404).json({
                message: "Category not found",
            });
        }

        return res.status(200).json(category);
    } catch (error) {
        return handleError(res, error, "updating category");
    }
};

// Delete category
const deleteCategory = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid category ID",
        });
    }

    try {
        const category = await Category.findByIdAndDelete(req.params.id);

        if (!category) {
            return res.status(404).json({
                message: "Category not found",
            });
        }

        return res.status(200).json({
            message: "Category deleted successfully",
        });
    } catch (error) {
        return handleError(res, error, "deleting category");
    }
};

module.exports = {
    getAllCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory,
};
