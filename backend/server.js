
const path = require("path");
const fs = require("fs");

// Load backend environment variables
const backendEnvPath = path.resolve(__dirname, ".env");

if (fs.existsSync(backendEnvPath)) {
    require("dotenv").config({ path: backendEnvPath });
} else {
    require("dotenv").config();
}

const express = require("express");
const cors = require("cors");
const supabase = require("./config/supabase");

// Import API routes
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const platformManagerRoutes = require("./routes/platformManagerRoutes");
const storycardRoutes = require("./routes/storycardRoutes");
const contributionRoutes = require("./routes/contributionRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");
const favouriteRoutes = require("./routes/favouriteRoutes");
const historyRoutes = require("./routes/historyRoutes");
const trailRoutes = require("./routes/trailRoutes");

const app = express();

// Allowed frontend origins
const allowedOrigins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    process.env.FRONTEND_URL?.replace(/\/+$/, "")
].filter(Boolean);

const isDevelopment =
    process.env.NODE_ENV !== "production";

// CORS configuration
app.use(cors({
    origin: (origin, callback) => {

        // Allow direct API requests
        if (!origin) {
            return callback(null, true);
        }

        // Allow configured frontend URLs
        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        // Allow local Wi-Fi development
        if (
            isDevelopment &&
            /^http:\/\/192\.168\.\d{1,3}\.\d{1,3}:5173$/.test(origin)
        ) {
            return callback(null, true);
        }

        // Block unrecognised origins
        return callback(
            new Error("Not allowed by CORS")
        );
    }
}));

// JSON request middleware
app.use(express.json());

// Authentication routes
app.use("/api/auth", authRoutes);

// User Admin routes
app.use("/api/admin", adminRoutes);

// Platform Manager routes
app.use("/api/platform-manager", platformManagerRoutes);

// Public storycard routes
app.use("/api/storycards", storycardRoutes);

// Plant Enthusiast contributions
app.use("/api/contributions", contributionRoutes);

// Feedback form (logged-in users)
app.use("/api/feedback", feedbackRoutes);

// Favourites / bookmarks (logged-in users)
app.use("/api/favourites", favouriteRoutes);

// Recognition history (logged-in users)
app.use("/api/history", historyRoutes);

// Trail games and leaderboards (logged-in users)
app.use("/api/trails", trailRoutes);

// Supabase connection health check
async function healthCheck(req, res) {

    try {

        const { error } = await supabase
            .from("profiles")
            .select("id")
            .limit(1);

        if (error) {
            throw error;
        }

        return res.json({
            message: "GardenLens API is running",
            database: "Supabase connected successfully"
        });

    } catch (error) {

        console.error(
            "Supabase connection failed:",
            error.message
        );

        return res.status(500).json({
            message: "Supabase connection failed"
        });
    }
}

// Support both existing and new health check endpoints
app.get("/", healthCheck);
app.get("/api/health", healthCheck);

// Start backend server
const PORT = Number(process.env.PORT) || 5000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(
        `GardenLens server running on port ${PORT}`
    );
});
