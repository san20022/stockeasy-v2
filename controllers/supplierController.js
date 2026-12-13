
const mongoose = require("mongoose");
const Supplier = require("../models/Supplier");

// Handle database and validation errors consistently
const handleError = (res, error, operation) => {
    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {
        return res.status(400).json({
            message: `Invalid supplier data: ${operation}`,
        });
    }

    return res.status(500).json({
        message: `Internal server error while ${operation}`,
    });
};

// Get all suppliers
const getAllSuppliers = async (req, res) => {
    try {
        const suppliers = await Supplier.find();
        return res.status(200).json(suppliers);
    } catch (error) {
        return handleError(res, error, "retrieving suppliers");
    }
};

// Get supplier by ID
const getSupplierById = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid supplier ID",
        });
    }

    try {
        const supplier = await Supplier.findById(req.params.id);

        if (!supplier) {
            return res.status(404).json({
                message: "Supplier not found",
            });
        }

        return res.status(200).json(supplier);
    } catch (error) {
        return handleError(res, error, "retrieving supplier");
    }
};

// Create supplier
const createSupplier = async (req, res) => {
    try {
        const supplier = new Supplier(req.body);
        const savedSupplier = await supplier.save();

        return res.status(201).json(savedSupplier);
    } catch (error) {
        return handleError(res, error, "creating supplier");
    }
};

// Update supplier
const updateSupplier = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid supplier ID",
        });
    }

    try {
        const supplier = await Supplier.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true,
            }
        );

        if (!supplier) {
            return res.status(404).json({
                message: "Supplier not found",
            });
        }

        return res.status(200).json(supplier);
    } catch (error) {
        return handleError(res, error, "updating supplier");
    }
};

// Delete supplier
const deleteSupplier = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid supplier ID",
        });
    }

    try {
        const supplier = await Supplier.findByIdAndDelete(req.params.id);

        if (!supplier) {
            return res.status(404).json({
                message: "Supplier not found",
            });
        }

        return res.status(200).json({
            message: "Supplier deleted successfully",
        });
    } catch (error) {
        return handleError(res, error, "deleting supplier");
    }
};

module.exports = {
    getAllSuppliers,
    getSupplierById,
    createSupplier,
    updateSupplier,
    deleteSupplier,
};
