
const express = require("express");
const router = express.Router();

const bcrypt = require("bcryptjs");
const User = require("../models/User");

const { verifyToken, adminOnly } =
    require("../middleware/authMiddleware");

// ================= CREATE DEPARTMENT USER =================

router.post("/", verifyToken, adminOnly, async (req, res) => {
    try {
        const { name, email, password, department } = req.body;

        // Validate fields
        if (!name || !email || !password || !department) {
            return res.status(400).json({
                message: "Please enter all required details"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters"
            });
        }

        // Only allow these departments
        const allowedDepartments = [
            "Supplier",
            "Material",
            "Inventory",
            "Disruption",
            "Team"
        ];

        if (!allowedDepartments.includes(department)) {
            return res.status(400).json({
                message: "Invalid department selected"
            });
        }

        // Check duplicate email
        const existingUser = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create department account
        const newUser = new User({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password: hashedPassword,
            role: "Department User",
            department: department
        });

        await newUser.save();

        res.status(201).json({
            message: "Department account created successfully!",
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role,
                department: newUser.department
            }
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// ================= GET ALL DEPARTMENT USERS =================

router.get("/", verifyToken, adminOnly, async (req, res) => {
    try {
        const users = await User.find({
            role: "Department User"
        }).select("-password");

        res.status(200).json(users);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

module.exports = router;
