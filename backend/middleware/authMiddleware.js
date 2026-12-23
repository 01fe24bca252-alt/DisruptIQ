
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured. Set it before starting the server.");
}

// Verify login token
const verifyToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(token, JWT_SECRET);

        const user = await User.findById(decoded.userId).select("-password");

        if (!user || !user.isActive) {
            return res.status(401).json({
                message: "User account is invalid or inactive"
            });
        }

        req.user = user;

        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired login token"
        });
    }
};

// Allow only Admin
const adminOnly = (req, res, next) => {
    if (!req.user || req.user.role !== "Admin") {
        return res.status(403).json({
            message: "Only Admin can perform this action"
        });
    }

    next();
};

// Allow Admin or the assigned Department User(s)
const allowDepartment = (...departments) => {
    return (req, res, next) => {
        if (req.user.role === "Admin") {
            return next();
        }

        if (
            req.user.role === "Department User" &&
            departments.includes(req.user.department)
        ) {
            return next();
        }

        return res.status(403).json({
            message: "You are not authorized to access this department"
        });
    };
};
module.exports = {
    verifyToken,
    adminOnly,
    allowDepartment
};