
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./db");

const authRoutes = require("./routes/authRoutes");
const ticketRoutes = require("./routes/ticketRoutes");

const { checkSLABreaches } = require("./services/slaMonitor");

const app = express();
const PORT = process.env.PORT || 3000;

// CORS CONFIGURATION
app.use(cors({
    origin: [
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

// BODY PARSER
app.use(express.json());
// ROOT ROUTE
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to SLAspire Backend API",
        application: "SLAspire",
        version: "1.0.0",
        status: "Operational"
    });
});

// HEALTH CHECK
app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Ticket Aging and Breach Management API is running",
        status: "Healthy"
    });
});

// AUTHENTICATION ROUTES
app.use("/api/auth", authRoutes);

// TICKET ROUTES
app.use("/api/tickets", ticketRoutes);

// START SERVER
const startServer = async () => {
    try {
        await connectDB();

        // Run SLA monitoring immediately after startup
        await checkSLABreaches();

        // Automatically check every 60 seconds
        setInterval(async () => {
            try {
                await checkSLABreaches();
            } catch (error) {
                console.error("SLA monitoring error:", error.message);
            }
        }, 60 * 1000);

        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
            console.log(`Health Check: http://localhost:${PORT}/health`);
            console.log("Authentication routes connected");
            console.log("Ticket routes connected");
            console.log("CORS enabled for frontend");
            console.log("SLA monitoring active - checking every 60 seconds");
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
