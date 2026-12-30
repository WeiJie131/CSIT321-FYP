const express = require("express");
const crypto = require("crypto");
const supabase = require("../config/supabase");
const requireActiveUser = require("../middleware/requireActiveUser");
const { TRAILS, PLANTS_PER_GAME } = require("../config/trails");

const router = express.Router();

// A game that has run longer than this can no longer be finished
const SESSION_LIMIT_MS = 60 * 60 * 1000;

// Finding 3 plants takes at least a few seconds, so shorter times are
// raised to this minimum
const MIN_DURATION_MS = 3000;

const LEADERBOARD_SIZE = 20;

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;


// Random shuffle that is not predictable
function shuffle(items) {
    const list = [...items];

    for (let i = list.length - 1; i > 0; i--) {
        const j = crypto.randomInt(i + 1);
        [list[i], list[j]] = [list[j], list[i]];
    }

    return list;
}


// "Erica Gan" -> "Erica G."
function shortName(fullName) {
    const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);

    if (parts.length === 0) return "Player";
    if (parts.length === 1) return parts[0];

    return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}


// Published storycards for a list of class codes
async function getStorycards(classCodes) {
    const { data, error } = await supabase
        .from("storycards")
        .select("id, class_code, name, image_path")
        .in("class_code", classCodes)
        .eq("publication_status", "published");

    if (error) throw error;

    return data || [];
}


// Shape a session for the frontend
async function formatSession(session) {
    const trail = TRAILS[session.trail_id];
    const storycards = await getStorycards(session.targets);

    const plants = session.targets.map((classCode) => {
        const storycard = storycards.find(
            (item) => item.class_code === classCode
        );
        const fallback = trail.plants.find(
            (plant) => plant.classCode === classCode
        );

        return {
            classCode,
            storycardId: storycard?.id ?? null,
            name: storycard?.name || fallback?.name || classCode,
            imagePath: storycard?.image_path ?? null,
            found: session.found.includes(classCode)
        };
    });

    const startedAtMs = new Date(session.started_at).getTime();

    return {
        id: session.id,
        trailId: session.trail_id,
        trailTitle: trail.title,
        status: session.status,
        expired:
            session.status === "in_progress" &&
            Date.now() - startedAtMs > SESSION_LIMIT_MS,
        startedAt: session.started_at,
        finishedAt: session.finished_at,
        durationMs: session.duration_ms,
        // Lets the browser correct for a wrong device clock
        serverNow: new Date().toISOString(),
        plants
    };
}


// Load one of the logged-in user's sessions
async function loadOwnSession(sessionId, userId) {
    if (!UUID_PATTERN.test(sessionId)) return null;

    const { data, error } = await supabase
        .from("trail_sessions")
        .select("*")
        .eq("id", sessionId)
        .eq("user_id", userId)
        .maybeSingle();

    if (error) throw error;

    return data;
}


// Start a new game: the server picks 3 of the trail's 9 plants at random
router.post("/start", requireActiveUser, async (req, res) => {
    try {
        const trail = TRAILS[req.body?.trailId];

        if (!trail) {
            return res.status(400).json({
                message: "Unknown trail."
            });
        }

        // Only plants with a published storycard can be used
        const published = await getStorycards(
            trail.plants.map((plant) => plant.classCode)
        );

        const available = [
            ...new Set(published.map((item) => item.class_code))
        ];

        if (available.length < PLANTS_PER_GAME) {
            return res.status(503).json({
                message: "This trail isn't ready yet. Please try again later."
            });
        }

        const targets = shuffle(available).slice(0, PLANTS_PER_GAME);

        const { data, error } = await supabase
            .from("trail_sessions")
            .insert({
                user_id: req.user.id,
                trail_id: trail.id,
                targets
            })
            .select("*")
            .single();

        if (error) throw error;

        return res.status(201).json({
            session: await formatSession(data)
        });

    } catch (error) {
        console.error("Start trail error:", error.message);

        return res.status(500).json({
            message: "Unable to start the trail."
        });
    }
});


// Load a game (used when coming back from the camera or refreshing)
router.get("/sessions/:id", requireActiveUser, async (req, res) => {
    try {
        const session = await loadOwnSession(req.params.id, req.user.id);

        if (!session) {
            return res.status(404).json({
                message: "Game not found."
            });
        }

        return res.json({
            session: await formatSession(session)
        });

    } catch (error) {
        console.error("Load trail game error:", error.message);

        return res.status(500).json({
            message: "Unable to load the game."
        });
    }
});


// Record a plant found by the camera. The 3rd one finishes the game.
router.post("/sessions/:id/found", requireActiveUser, async (req, res) => {
    try {
        const classCode = req.body?.classCode;

        if (
            typeof classCode !== "string" ||
            !/^Z\d+\.\d+$/.test(classCode)
        ) {
            return res.status(400).json({
                message: "Invalid plant."
            });
        }

        const session = await loadOwnSession(req.params.id, req.user.id);

        if (!session) {
            return res.status(404).json({
                message: "Game not found."
            });
        }

        // Already finished: nothing more to record
        if (session.status === "completed") {
            return res.json({
                result: "already_completed",
                session: await formatSession(session)
            });
        }

        const now = Date.now();
        const startedAtMs = new Date(session.started_at).getTime();

        if (now - startedAtMs > SESSION_LIMIT_MS) {
            return res.status(410).json({
                message: "This game has expired. Please start a new trail."
            });
        }

        if (!session.targets.includes(classCode)) {
            return res.status(200).json({
                result: "not_a_target",
                session: await formatSession(session)
            });
        }

        if (session.found.includes(classCode)) {
            return res.json({
                result: "already_found",
                session: await formatSession(session)
            });
        }

        const found = [...session.found, classCode];
        const completed = found.length === session.targets.length;

        const changes = { found };

        if (completed) {
            changes.status = "completed";
            changes.finished_at = new Date(now).toISOString();
            changes.duration_ms = Math.max(
                MIN_DURATION_MS,
                now - startedAtMs
            );
        }

        const { data, error } = await supabase
            .from("trail_sessions")
            .update(changes)
            .eq("id", session.id)
            .eq("status", "in_progress")
            .select("*")
            .single();

        if (error) throw error;

        return res.json({
            result: completed ? "completed" : "found",
            session: await formatSession(data)
        });

    } catch (error) {
        console.error("Record found plant error:", error.message);

        return res.status(500).json({
            message: "Unable to record this plant."
        });
    }
});


// Leaderboard: each player's best time, fastest first
router.get("/:trailId/leaderboard", requireActiveUser, async (req, res) => {
    try {
        const trail = TRAILS[req.params.trailId];

        if (!trail) {
            return res.status(400).json({
                message: "Unknown trail."
            });
        }

        const { data: rows, error } = await supabase
            .from("trail_sessions")
            .select("user_id, duration_ms")
            .eq("trail_id", trail.id)
            .eq("status", "completed")
            .order("duration_ms", { ascending: true })
            .limit(1000);

        if (error) throw error;

        // Rows are fastest first, so the first row per user is their best
        const seen = new Set();
        const bestPerUser = [];

        for (const row of rows || []) {
            if (seen.has(row.user_id)) continue;

            seen.add(row.user_id);
            bestPerUser.push(row);
        }

        const top = bestPerUser.slice(0, LEADERBOARD_SIZE);

        const { data: profiles, error: profileError } = await supabase
            .from("profiles")
            .select("id, full_name, country")
            .in("id", top.map((row) => row.user_id));

        if (profileError) throw profileError;

        const leaderboard = top.map((row, index) => {
            const profile = profiles?.find((p) => p.id === row.user_id);

            return {
            rank: index + 1,
            name: shortName(profile?.full_name),
            country: profile?.country || null,
            durationMs: row.duration_ms,
            isYou: row.user_id === req.user.id
            };
        });

        // The logged-in player's most recent and best times
        const { data: mine, error: mineError } = await supabase
            .from("trail_sessions")
            .select("duration_ms, finished_at")
            .eq("trail_id", trail.id)
            .eq("user_id", req.user.id)
            .eq("status", "completed")
            .order("finished_at", { ascending: false })
            .limit(100);

        if (mineError) throw mineError;

        // The player's own country, for the big flag at the top
        const { data: myProfile } = await supabase
            .from("profiles")
            .select("country")
            .eq("id", req.user.id)
            .maybeSingle();

        const myRank =
            bestPerUser.findIndex((row) => row.user_id === req.user.id) + 1;

        return res.json({
            trailId: trail.id,
            trailTitle: trail.title,
            leaderboard,
            me: {
                lastMs: mine?.[0]?.duration_ms ?? null,
                bestMs: mine?.length
                    ? Math.min(...mine.map((row) => row.duration_ms))
                    : null,
                rank: myRank || null,
                country: myProfile?.country || null
            }
        });

    } catch (error) {
        console.error("Leaderboard error:", error.message);

        return res.status(500).json({
            message: "Unable to load the leaderboard."
        });
    }
});

module.exports = router;
