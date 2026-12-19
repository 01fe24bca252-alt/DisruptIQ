
const mongoose = require("mongoose");

const disruptionSchema = new mongoose.Schema(
    {
        disruptionType: {
            type: String,
           
enum: [
    "Delivery Delay",
    "Supplier Issue",
    "Transportation Issue",
    "Material Shortage",
    "Other"
],

            required: true
        },

        description: {
            type: String,
            required: true
        },

        inventoryItem: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Inventory",
            required: true
        },

        expectedDelayDays: {
            type: Number,
            required: true,
            min: 0
        },

        reportedBy: {
            type: String,
            required: true
        },

        priority: {
            type: String,
            enum: ["Critical", "High", "Medium", "Low"],
            default: "Low"
        },

        explanation: {
            type: String,
            default: ""
        },

        recommendedAction: {
            type: String,
            default: ""
        },

        assignedTeam: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Team",
            default: null
        },

        status: {
            type: String,
            enum: [
                "Reported",
                "Under Review",
                "Action Assigned",
                "In Progress",
                "Resolved"
            ],
            default: "Reported"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Disruption", disruptionSchema);
