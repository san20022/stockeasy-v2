
const mongoose = require("mongoose");
const InventoryTransaction = require("../models/InventoryTransaction");
const Product = require("../models/Product");

const calculateQuantity = (currentQuantity, type, quantity) => {
    if (type === "addition") {
        return currentQuantity + quantity;
    }

    if (type === "removal") {
        return currentQuantity - quantity;
    }

    return quantity;
};

const handleUnexpectedError = (res, error, operation) => {
    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {
        return res.status(400).json({
            message: `Invalid transaction data while ${operation}`,
        });
    }

    return res.status(500).json({
        message: `Internal server error while ${operation}`,
    });
};

const getAllTransactions = async (req, res) => {
    try {
        const transactions = await InventoryTransaction.find()
            .populate("productId");

        return res.status(200).json(transactions);
    } catch (error) {
        return handleUnexpectedError(
            res,
            error,
            "retrieving transactions"
        );
    }
};

const getTransactionById = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid transaction ID",
        });
    }

    try {
        const transaction = await InventoryTransaction.findById(
            req.params.id
        ).populate("productId");

        if (!transaction) {
            return res.status(404).json({
                message: "Transaction not found",
            });
        }

        return res.status(200).json(transaction);
    } catch (error) {
        return handleUnexpectedError(
            res,
            error,
            "retrieving transaction"
        );
    }
};

const createTransaction = async (req, res) => {
    const { productId, type, quantity, notes } = req.body;

    if (
        !mongoose.isValidObjectId(productId) ||
        !["addition", "removal", "adjustment"].includes(type) ||
        !Number.isInteger(quantity) ||
        quantity < 1
    ) {
        return res.status(400).json({
            message: "A valid productId, transaction type, and positive integer quantity are required",
        });
    }

    let session;

    try {
        session = await mongoose.startSession();

        let savedTransaction;
        let updatedProduct;

        await session.withTransaction(async () => {
            const product = await Product.findById(productId).session(session);

            if (!product) {
                throw new Error("PRODUCT_NOT_FOUND");
            }

            const previousQuantity = product.quantity;
            const newQuantity = calculateQuantity(
                previousQuantity,
                type,
                quantity
            );

            if (newQuantity < 0) {
                throw new Error("INSUFFICIENT_INVENTORY");
            }

            product.quantity = newQuantity;
            await product.save({ session });

            const transaction = new InventoryTransaction({
                productId,
                type,
                quantity,
                previousQuantity,
                notes,
            });

            savedTransaction = await transaction.save({ session });
            updatedProduct = product;
        });

        return res.status(201).json({
            message: "Inventory transaction created successfully",
            transaction: savedTransaction,
            updatedProduct,
        });
    } catch (error) {
        if (error.message === "PRODUCT_NOT_FOUND") {
            return res.status(404).json({
                message: "Product not found",
            });
        }

        if (error.message === "INSUFFICIENT_INVENTORY") {
            return res.status(400).json({
                message: "Insufficient inventory. Quantity cannot be negative.",
            });
        }

        return handleUnexpectedError(
            res,
            error,
            "creating transaction"
        );
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

const updateTransaction = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid transaction ID",
        });
    }

    const { type, quantity, notes } = req.body;

    if (
        !["addition", "removal", "adjustment"].includes(type) ||
        !Number.isInteger(quantity) ||
        quantity < 1
    ) {
        return res.status(400).json({
            message: "A valid transaction type and positive integer quantity are required",
        });
    }

    let session;

    try {
        session = await mongoose.startSession();

        let updatedTransaction;
        let updatedProduct;

        await session.withTransaction(async () => {
            const transaction = await InventoryTransaction.findById(
                req.params.id
            ).session(session);

            if (!transaction) {
                throw new Error("TRANSACTION_NOT_FOUND");
            }

            const latestTransaction = await InventoryTransaction.findOne({
                productId: transaction.productId,
            })
                .sort({ createdAt: -1, _id: -1 })
                .session(session);

            if (
                !latestTransaction ||
                latestTransaction._id.toString() !== transaction._id.toString()
            ) {
                throw new Error("NOT_LATEST_TRANSACTION");
            }

            const product = await Product.findById(
                transaction.productId
            ).session(session);

            if (!product) {
                throw new Error("PRODUCT_NOT_FOUND");
            }

            const previousQuantity = transaction.previousQuantity;

            const newQuantity = calculateQuantity(
                previousQuantity,
                type,
                quantity
            );

            if (newQuantity < 0) {
                throw new Error("INSUFFICIENT_INVENTORY");
            }

            product.quantity = newQuantity;
            await product.save({ session });

            transaction.type = type;
            transaction.quantity = quantity;
            transaction.previousQuantity = previousQuantity;
            transaction.notes = notes;

            updatedTransaction = await transaction.save({ session });
            updatedProduct = product;
        });

        return res.status(200).json({
            message: "Transaction updated successfully",
            transaction: updatedTransaction,
            updatedProduct,
        });
    } catch (error) {
        const errors = {
            TRANSACTION_NOT_FOUND: [
                404,
                "Transaction not found",
            ],
            NOT_LATEST_TRANSACTION: [
                400,
                "Only the latest transaction for a product can be updated",
            ],
            PRODUCT_NOT_FOUND: [
                404,
                "Product not found",
            ],
            INSUFFICIENT_INVENTORY: [
                400,
                "Insufficient inventory. Quantity cannot be negative.",
            ],
        };

        if (errors[error.message]) {
            return res.status(errors[error.message][0]).json({
                message: errors[error.message][1],
            });
        }

        return handleUnexpectedError(
            res,
            error,
            "updating transaction"
        );
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

const deleteTransaction = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid transaction ID",
        });
    }

    let session;

    try {
        session = await mongoose.startSession();

        let deletedTransaction;

        await session.withTransaction(async () => {
            const transaction = await InventoryTransaction.findById(
                req.params.id
            ).session(session);

            if (!transaction) {
                throw new Error("TRANSACTION_NOT_FOUND");
            }

            const latestTransaction = await InventoryTransaction.findOne({
                productId: transaction.productId,
            })
                .sort({ createdAt: -1, _id: -1 })
                .session(session);

            if (
                !latestTransaction ||
                latestTransaction._id.toString() !== transaction._id.toString()
            ) {
                throw new Error("NOT_LATEST_TRANSACTION");
            }

            const product = await Product.findById(
                transaction.productId
            ).session(session);

            if (!product) {
                throw new Error("PRODUCT_NOT_FOUND");
            }

            product.quantity = transaction.previousQuantity;
            await product.save({ session });

            deletedTransaction = await InventoryTransaction.findByIdAndDelete(
                req.params.id,
                { session }
            );
        });

        return res.status(200).json({
            message: "Transaction deleted and inventory restored successfully",
            deletedTransaction,
        });
    } catch (error) {
        const errors = {
            TRANSACTION_NOT_FOUND: [
                404,
                "Transaction not found",
            ],
            NOT_LATEST_TRANSACTION: [
                400,
                "Only the latest transaction for a product can be deleted",
            ],
            PRODUCT_NOT_FOUND: [
                404,
                "Product not found",
            ],
        };

        if (errors[error.message]) {
            return res.status(errors[error.message][0]).json({
                message: errors[error.message][1],
            });
        }

        return handleUnexpectedError(
            res,
            error,
            "deleting transaction"
        );
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

module.exports = {
    getAllTransactions,
    getTransactionById,
    createTransaction,
    updateTransaction,
    deleteTransaction,
};
