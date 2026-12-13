
import express from "express";
import "dotenv/config";
import cors from "cors";
import cookieParser from "cookie-parser";
import { connectToDatabase } from "./config/db.js";
import authRouter from "./routes/authRoutes.js";
import projectRouter from "./routes/projectRoutes.js";

const app = express();
const requiredEnv = ["MONGODB_URI", "JWT_SECRET", "OPENROUTER_API_KEY"];
const missingEnv = requiredEnv.filter((name) => !process.env[name]?.trim());
if (missingEnv.length) {
    throw new Error(`Missing required environment variables: ${missingEnv.join(", ")}`);
}

await connectToDatabase();

const allowedOrigins = new Set([
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://aurevo-weld.vercel.app",
    ...(process.env.ORIGINS ?? "").split(",").map((origin) => origin.trim()).filter(Boolean),
]);

app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
            callback(null, true);
            return;
        }
        callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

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

app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err);
    console.error(`[Error]: ${err.message}`);
    res.status(err.status || 500).json({ error: err.message });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`Aurevo AI Engine is running on port http://localhost:${port}`);
});
