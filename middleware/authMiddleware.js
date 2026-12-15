
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const RevokedToken = require("../models/RevokedToken");

const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication token required"
            });
        }

        const token = authHeader.split(" ")[1];

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured");
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const revokedToken = await RevokedToken.findOne({
            token
        });

        if (revokedToken) {
            return res.status(401).json({
                success: false,
                message: "Token has been revoked"
            });
        }

        const user = await User.findById(decoded.id);

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: "User account is unavailable"
            });
        }

        req.user = user;

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired authentication token"
        });
    }
};

module.exports = { protect };
