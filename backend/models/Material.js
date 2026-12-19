
const mongoose = require("mongoose");

const materialSchema = new mongoose.Schema(
    {
        materialName: {
            type: String,
            required: true,
            trim: true
        },

        materialCode: {
            type: String,
            required: true,
            unique: true
        },

        category: {
            type: String,
            required: true
        },

        criticality: {
            type: String,
            enum: ["Critical", "High", "Medium", "Low"],
            required: true
        },

        supplier: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Supplier",
            required: true
        }
    },
    { timestamps: true }
);

const Material = mongoose.model("Material", materialSchema);

module.exports = Material;
