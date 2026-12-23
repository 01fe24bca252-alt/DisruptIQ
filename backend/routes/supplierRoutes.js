
const express = require("express");
const router = express.Router();

const Supplier = require("../models/Supplier");

const { verifyToken, allowDepartment } =
    require("../middleware/authMiddleware");

// Verify login for all supplier routes
router.use(verifyToken);

// Add a supplier (Admin or Supplier department only)
router.post("/", allowDepartment("Supplier"), async (req, res) => {
    try {
        const supplier = new Supplier(req.body);
        const savedSupplier = await supplier.save();

        res.status(201).json(savedSupplier);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Allow Admin, Supplier and Material users to READ suppliers
router.get("/", async (req, res) => {
    try {
        const allowed =
            req.user.role === "Admin" ||
            (
                req.user.role === "Department User" &&
                ["Supplier", "Material"].includes(req.user.department)
            );

        if (!allowed) {
            return res.status(403).json({
                message: "You are not authorized to view suppliers"
            });
        }

        const suppliers = await Supplier.find({
            status: "Active"
        });

        res.json(suppliers);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
