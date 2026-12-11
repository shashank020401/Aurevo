
import express from "express";
import "dotenv/config";
import cors from "cors";
import cookieParser from "cookie-parser";
import { connectToDatabase } from "./config/db.js";
import authRouter from "./routes/authRoutes.js";
import projectRouter from "./routes/projectRoutes.js";

const app = express();

await connectToDatabase();

app.use(cors({ origin: process.env.ORIGINS.split(","), credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Centralized error handling middleware
app.use((err, _req, res, _next) => {
    console.error(`[Error]: ${err.message}`);
    res.status(500).json({
        error: err.message
    })
})

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        name: "Aurevo",
        service: "AI Website Builder API",
        version: "4.2.0",
        status: "Operational",
        message: "Welcome to Aurevo AI Engine — Building tomorrow's web, one prompt at a time.",
        tagline: "Your Vision, Built.",
        environment: process.env.NODE_ENV || "development",
        timestamp: new Date().toISOString(),
    });
});
app.use("/api/auth", authRouter)
app.use("/api/projects", projectRouter)

const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`Aurevo AI Engine is running on port http://localhost:${port}`);
});