const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const { connectDB, sequelize } = require("./config/db");

// Load models and relationships
require("./models");

const authRoutes = require("./routes/authRoutes");
const documentRoutes = require("./routes/documentRoutes");
const analysisRoutes = require("./routes/analysisRoutes");

const { notFound, errorHandler } = require("./middleware/errorHandler");

// -------------------------
// Required configuration
// -------------------------

const REQUIRED_ENV = [
    "DB_NAME",
    "DB_USER",
    "DB_PASSWORD",
    "DB_HOST",
    "JWT_SECRET"
];

const missingEnv = REQUIRED_ENV.filter(
    (name) => !process.env[name]
);

if (missingEnv.length > 0) {
    console.error(
        `Missing required environment variables: ${missingEnv.join(", ")}. ` +
        "Copy .env.example to .env and fill in the values."
    );
    process.exit(1);
}

if (!process.env.ML_SERVICE_URL) {
    console.warn(
        "ML_SERVICE_URL is not set. Document analysis requests will fail until it is configured."
    );
}

// -------------------------
// Application
// -------------------------

const app = express();

app.disable("x-powered-by");

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// -------------------------
// Static uploads folder
// -------------------------

app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

// -------------------------
// Health and API routes
// -------------------------

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Fake Document Detector Backend is running"
    });
});

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        status: "ok",
        uptimeSeconds: Math.round(process.uptime()),
        environment: process.env.NODE_ENV || "development"
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/analysis", analysisRoutes);

// -------------------------
// Fallbacks
// -------------------------

app.use(notFound);
app.use(errorHandler);

// -------------------------
// Start server
// -------------------------

const PORT = Number(process.env.PORT) || 3000;

const startServer = async () => {
    try {
        await connectDB();

        // Create/update tables during development.
        await sequelize.sync();

        console.log("Database tables synchronized");

        const server = app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

        const shutdown = async (signal) => {
            console.log(`${signal} received. Closing server.`);

            server.close(async () => {
                await sequelize.close();
                process.exit(0);
            });
        };

        process.on("SIGTERM", () => shutdown("SIGTERM"));
        process.on("SIGINT", () => shutdown("SIGINT"));

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

// Only start listening when run directly (not when required by tests).
if (require.main === module) {
    startServer();
}

module.exports = app;
