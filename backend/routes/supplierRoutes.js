
const express = require("express");
const router = express.Router();

const Supplier = require("../models/Supplier");

const { verifyToken, allowDepartment } =
    require("../middleware/authMiddleware");

// Protect all supplier routes
router.use(verifyToken, allowDepartment("Supplier"));

// Add a supplier
router.post("/", async (req, res) => {
    try {
        const supplier = new Supplier(req.body);
        const savedSupplier = await supplier.save();

        res.status(201).json(savedSupplier);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Get all suppliers
router.get("/", async (req, res) => {
    try {
        const suppliers = await Supplier.find();
        res.json(suppliers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
