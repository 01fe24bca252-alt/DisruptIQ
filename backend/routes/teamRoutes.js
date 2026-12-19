
const express = require("express");
const router = express.Router();

const Team = require("../models/Team");

const { verifyToken, allowDepartment } =
    require("../middleware/authMiddleware");

// Protect all team routes
router.use(verifyToken, allowDepartment("Team"));

// Add a new team
router.post("/", async (req, res) => {
    try {
        const team = new Team(req.body);
        const savedTeam = await team.save();

        res.status(201).json({
            message: "Team added successfully",
            team: savedTeam
        });
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// Get all teams
router.get("/", async (req, res) => {
    try {
        const teams = await Team.find().sort({ createdAt: -1 });

        res.status(200).json(teams);
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// Get one team by ID
router.get("/:id", async (req, res) => {
    try {
        const team = await Team.findById(req.params.id);

        if (!team) {
            return res.status(404).json({
                message: "Team not found"
            });
        }

        res.status(200).json(team);
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// Update a team
router.put("/:id", async (req, res) => {
    try {
        const updatedTeam = await Team.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!updatedTeam) {
            return res.status(404).json({
                message: "Team not found"
            });
        }

        res.status(200).json({
            message: "Team updated successfully",
            team: updatedTeam
        });
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// Delete a team
router.delete("/:id", async (req, res) => {
    try {
        const deletedTeam = await Team.findByIdAndDelete(req.params.id);

        if (!deletedTeam) {
            return res.status(404).json({
                message: "Team not found"
            });
        }

        res.status(200).json({
            message: "Team deleted successfully"
        });
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

module.exports = router;
