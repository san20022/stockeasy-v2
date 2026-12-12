
const mongoose = require("mongoose");

const inventoryTransactionSchema = new mongoose.Schema(
    {
        productId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },
        type: {
            type: String,
            enum: ["addition", "removal", "adjustment"],
            required: true,
        },
        quantity: {
            type: Number,
            required: true,
            min: 1,
        },
        previousQuantity: {
            type: Number,
            required: true,
            min: 0,
        },
        notes: {
            type: String,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model(
    "InventoryTransaction",
    inventoryTransactionSchema
);
