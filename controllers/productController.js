
const mongoose = require("mongoose");
const Product = require("../models/Product");

// Handle database and validation errors consistently
const handleError = (res, error, operation) => {
    if (error.code === 11000) {
        return res.status(409).json({
            message: "A product with this SKU already exists",
        });
    }

    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {
        return res.status(400).json({
            message: `Invalid product data: ${operation}`,
        });
    }

    return res.status(500).json({
        message: `Internal server error while ${operation}`,
    });
};

// Get all products
const getAllProducts = async (req, res) => {
    try {
        const products = await Product.find();
        return res.status(200).json(products);
    } catch (error) {
        return handleError(res, error, "retrieving products");
    }
};

// Get a product by ID
const getProductById = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid product ID" });
    }

    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        return res.status(200).json(product);
    } catch (error) {
        return handleError(res, error, "retrieving product");
    }
};

// Create a product
const createProduct = async (req, res) => {
    try {
        const product = new Product(req.body);
        const savedProduct = await product.save();

        return res.status(201).json(savedProduct);
    } catch (error) {
        return handleError(res, error, "creating product");
    }
};

// Update a product
const updateProduct = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid product ID" });
    }

    try {
        const product = await Product.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        return res.status(200).json(product);
    } catch (error) {
        return handleError(res, error, "updating product");
    }
};

// Delete a product
const deleteProduct = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid product ID" });
    }

    try {
        const product = await Product.findByIdAndDelete(req.params.id);

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        return res.status(200).json({
            message: "Product deleted successfully",
        });
    } catch (error) {
        return handleError(res, error, "deleting product");
    }
};

module.exports = {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
};
