
require("dotenv").config();
const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");

// Import routes
const authRoutes = require("./routes/authRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const disruptionRoutes = require("./routes/disruptionRoutes");
const supplierRoutes = require("./routes/supplierRoutes");
const materialRoutes = require("./routes/materialRoutes");
const teamRoutes = require("./routes/teamRoutes");
const userRoutes = require("./routes/userRoutes");

// Initialize Express
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/teams", teamRoutes);

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/disruptions", disruptionRoutes);
app.use("/api/suppliers", supplierRoutes);
app.use("/api/materials", materialRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/users", userRoutes);

// Test route
app.get("/", (req, res) => {
    res.send("DisruptIQ Supply Chain Intelligence System is Running!");
});

// Start server
const startServer = async () => {
    await connectDB();

    app.listen(5000, () => {
        console.log("Server running at http://localhost:5000");
    });
};

startServer();
