
const express = require("express");
const router = express.Router();

const Disruption = require("../models/Disruption");
const Inventory = require("../models/Inventory");
const evaluateDisruption = require("../services/intelligenceEngine");

const { verifyToken, allowDepartment } =
    require("../middleware/authMiddleware");

// Protect all disruption routes
router.use(verifyToken, allowDepartment("Disruption"));

// Report a new disruption
router.post("/", async (req, res) => {
    try {
        const {
            disruptionType,
            description,
            inventoryItem,
            expectedDelayDays,
            reportedBy
        } = req.body;

        // Validate inventory
        const inventory = await Inventory.findById(inventoryItem)
            .populate("material");

        if (!inventory) {
            return res.status(404).json({
                message: "Inventory item not found"
            });
        }

        // Apply rule-based intelligence
        const analysis = evaluateDisruption(
            inventory,
            Number(expectedDelayDays)
        );

        // Save disruption with calculated priority
        const disruption = new Disruption({
            disruptionType,
            description,
            inventoryItem,
            expectedDelayDays: Number(expectedDelayDays),
            reportedBy,
            priority: analysis.priority,
            explanation: analysis.explanation,
            recommendedAction: analysis.recommendedAction
        });

        const savedDisruption = await disruption.save();

        const result = await Disruption.findById(savedDisruption._id)
            .populate({
                path: "inventoryItem",
                populate: {
                    path: "material"
                }
            });

        res.status(201).json({
            message: "Disruption reported successfully",
            analysis,
            disruption: result
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// Get all disruptions
router.get("/", async (req, res) => {
    try {
        const disruptions = await Disruption.find()
            .populate({
                path: "inventoryItem",
                populate: {
                    path: "material"
                }
            })
            .populate("assignedTeam")
            .sort({ createdAt: -1 });

        res.status(200).json(disruptions);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

module.exports = router;
