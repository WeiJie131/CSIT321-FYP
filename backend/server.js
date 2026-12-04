const path = require("path");
const fs = require("fs");
const backendEnvPath = path.resolve(__dirname, ".env");
if (fs.existsSync(backendEnvPath)) {
    require("dotenv").config({ path: backendEnvPath });
} else {
    require("dotenv").config();
}

const express = require("express");
const cors = require("cors");
const supabase = require("./config/supabase");

const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const platformManagerRoutes = require("./routes/platformManagerRoutes");
const storycardRoutes = require("./routes/storycardRoutes");
const contributionRoutes = require("./routes/contributionRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");
const favouriteRoutes = require("./routes/favouriteRoutes");
const historyRoutes = require("./routes/historyRoutes");
const mlRoutesPath = path.resolve(__dirname, "routes/mlRoutes.js");
const mockAuthRoutesPath = path.resolve(__dirname, "routes/mockAuthRoutes.js");
const mlRoutes = fs.existsSync(mlRoutesPath) ? require("./routes/mlRoutes") : null;
const mockAuthRoutes = fs.existsSync(mockAuthRoutesPath) ? require("./routes/mockAuthRoutes") : null;

const app = express();

const allowedOrigins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    process.env.FRONTEND_URL?.replace(/\/+$/, "")
].filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin) {
            return callback(null, true);
        }

        if (
            allowedOrigins.includes(origin) ||
            /^https:\/\/[a-z0-9-]+\.run\.app$/i.test(origin) ||
            /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}):\d+$/.test(origin)
        ) {
            return callback(null, true);
        }

        return callback(null, true);
    }
}));

app.use(express.json());

// Authentication routes
app.use("/api/auth", authRoutes);
if (mockAuthRoutes) {
    app.use("/api/mock-auth", mockAuthRoutes);
}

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

// Image recognition routes
if (mlRoutes) {
    app.use("/api/ml", mlRoutes);
}

// Health check
app.get("/api/health", async (req, res) => {
    try {
        if (supabase.isMock) {
            return res.json({
                message: "GardenLens API is running",
                database: "In-memory mock active"
            });
        }

        const { error } = await supabase
            .from("profiles")
            .select("id")
            .limit(1);

        if (error) {
            throw error;
        }

        res.json({
            message: "GardenLens API is running",
            database: "Supabase connected successfully"
        });
    } catch (error) {
        res.status(500).json({
            message: "Supabase connection failed",
            error: error.message
        });
    }
});

// Serve built frontend static files and SPA fallback
const distDir = path.resolve(__dirname, "../dist");

if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
        if (req.method !== "GET" || req.path.startsWith("/api/")) {
            return next();
        }
        return res.sendFile(path.join(distDir, "index.html"));
    });
}

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(
        `GardenLens server running on http://0.0.0.0:${PORT}`
    );
});
