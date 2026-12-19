
const express = require("express");
const router = express.Router();

const Material = require("../models/Material");

const { verifyToken, allowDepartment } =
    require("../middleware/authMiddleware");

// Protect all material routes
router.use(verifyToken, allowDepartment("Material"));

// Add a material
router.post("/", async (req, res) => {
    try {
        const material = new Material(req.body);
        const savedMaterial = await material.save();

        res.status(201).json(savedMaterial);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Get all materials
router.get("/", async (req, res) => {
    try {
        const materials = await Material.find().populate("supplier");
        res.json(materials);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
