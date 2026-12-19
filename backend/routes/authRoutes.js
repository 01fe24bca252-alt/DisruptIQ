
const express = require("express");
const router = express.Router();

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// ================= LOGIN API =================

router.post("/login", async (req, res) => {
    try {
        const { email, password, department } = req.body;

        if (!email || !password || !department) {
            return res.status(400).json({
                message: "Please enter all login details"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase(),
            isActive: true
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Check selected department
        const validDepartment =
            user.role === "Admin"
                ? department === "Admin"
                : user.role === "Department User" &&
                  user.department === department;

        if (!validDepartment) {
            return res.status(403).json({
                message: "You are not authorized for this department"
            });
        }

        // Check password
        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                userId: user._id,
                role: user.role,
                department: user.department
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.status(200).json({
            message: "Login successful",
            token,
            user: {
                name: user.name,
                email: user.email,
                role: user.role,
                department: user.department
            }
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

module.exports = router;
