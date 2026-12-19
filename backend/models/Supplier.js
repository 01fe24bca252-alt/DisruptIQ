
const mongoose = require("mongoose");

const supplierSchema = new mongoose.Schema(
    {
        supplierName: {
            type: String,
            required: true,
            trim: true
        },

        contactPerson: {
            type: String,
            required: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true
        },

        phone: {
            type: String,
            required: true
        },

                address: {
            type: String,
            required: true,
            trim: true,
            validate: {
                validator: function(value) {
                    return /[a-zA-Z]/.test(value);
                },
                message: "Address must contain at least one letter."
            }
        },

        status: {
            type: String,
            enum: ["Active", "Inactive"],
            default: "Active"
        }
    },
    { timestamps: true }
);

const Supplier = mongoose.model("Supplier", supplierSchema);

module.exports = Supplier;
