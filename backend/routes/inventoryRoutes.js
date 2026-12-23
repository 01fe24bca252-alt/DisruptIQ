
const express = require("express");
const router = express.Router();

const Inventory = require("../models/Inventory");

const { verifyToken, allowDepartment } =
    require("../middleware/authMiddleware");

// All inventory routes require login
router.use(verifyToken);

// Add inventory: Admin and Inventory department only
router.post("/", allowDepartment("Inventory"), async (req, res) => {
    try {
        const inventory = new Inventory(req.body);
        const savedInventory = await inventory.save();

        const populatedInventory = await Inventory.findById(savedInventory._id)
            .populate({
                path: "material",
                populate: {
                    path: "supplier"
                }
            });

        res.status(201).json({
            message: "Inventory added successfully",
            inventory: populatedInventory
        });
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// View inventory: Admin, Inventory and Disruption departments
router.get("/", allowDepartment("Inventory", "Disruption"), async (req, res) => {
    try {
        const inventory = await Inventory.find()
            .populate({
                path: "material",
                populate: {
                    path: "supplier"
                }
            });

        res.status(200).json(inventory);
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// View inventory by ID: Admin, Inventory and Disruption departments
router.get("/:id", allowDepartment("Inventory", "Disruption"), async (req, res) => {
    try {
        const inventory = await Inventory.findById(req.params.id)
            .populate({
                path: "material",
                populate: {
                    path: "supplier"
                }
            });

        if (!inventory) {
            return res.status(404).json({
                message: "Inventory not found"
            });
        }

        res.status(200).json(inventory);
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

module.exports = router;
