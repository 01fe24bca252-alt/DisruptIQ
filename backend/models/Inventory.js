
const mongoose = require("mongoose");

const inventorySchema = new mongoose.Schema(
    {
        material: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Material",
            required: true
        },

        warehouse: {
            type: String,
            required: true
        },

        availableStock: {
            type: Number,
            required: true,
            min: 0
        },

        averageDailyUsage: {
            type: Number,
            required: true,
            min: 0
        },

        minimumStockLevel: {
            type: Number,
            default: 0,
            min: 0
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Inventory", inventorySchema);
