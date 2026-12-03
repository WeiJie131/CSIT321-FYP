const express = require("express");
const supabase = require("../config/supabase");
const requireActiveUser = require("../middleware/requireActiveUser");

const router = express.Router();

// The frontend shrinks photos to small JPEG thumbnails before sending,
// so this stays well under Express's default 100 KB request limit.
const MAX_IMAGE_LENGTH = 90000;
const HISTORY_LIMIT = 100;


// List the logged-in user's recognition history (newest first)
router.get("/", requireActiveUser, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("recognition_history")
            .select(`
                id,
                class_code,
                class_name,
                display_name,
                confidence,
                storycard_id,
                image_data,
                recognised_at
            `)
            .eq("user_id", req.user.id)
            .order("recognised_at", { ascending: false })
            .limit(HISTORY_LIMIT);

        if (error) throw error;

        return res.json({ history: data || [] });

    } catch (error) {
        console.error("Retrieve history error:", error.message);

        return res.status(500).json({
            message: "Unable to load your recognition history."
        });
    }
});


// Save a successful recognition
router.post("/", requireActiveUser, async (req, res) => {
    try {
        const {
            className,
            displayName,
            confidence,
            image
        } = req.body || {};

        if (
            typeof className !== "string" ||
            !className.trim() ||
            className.length > 120 ||
            typeof displayName !== "string" ||
            !displayName.trim() ||
            displayName.length > 120
        ) {
            return res.status(400).json({
                message: "Invalid recognition details."
            });
        }

        const cleanConfidence = Number(confidence);

        if (
            !Number.isFinite(cleanConfidence) ||
            cleanConfidence < 0 ||
            cleanConfidence > 1
        ) {
            return res.status(400).json({
                message: "Invalid confidence score."
            });
        }

        // Thumbnail is optional, but must be a small JPEG/PNG data URL
        let imageData = null;

        if (image != null && image !== "") {
            if (
                typeof image !== "string" ||
                image.length > MAX_IMAGE_LENGTH ||
                !/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(image)
            ) {
                return res.status(400).json({
                    message: "Invalid image."
                });
            }

            imageData = image;
        }

        // Z1.5 from Z1.5_Couroupita_Guianensis
        const classCode = className.match(/^Z\d+\.\d+/)?.[0] ?? null;

        // Link to the published storycard when one exists
        let storycardId = null;

        if (classCode) {
            const { data: storycard, error: storycardError } =
                await supabase
                    .from("storycards")
                    .select("id")
                    .eq("class_code", classCode)
                    .eq("publication_status", "published")
                    .maybeSingle();

            if (storycardError) throw storycardError;

            storycardId = storycard?.id ?? null;
        }

        const { data, error } = await supabase
            .from("recognition_history")
            .insert({
                user_id: req.user.id,
                class_code: classCode,
                class_name: className.trim(),
                display_name: displayName.trim(),
                confidence: cleanConfidence,
                storycard_id: storycardId,
                image_data: imageData
            })
            .select("id, recognised_at")
            .single();

        if (error) throw error;

        return res.status(201).json({
            message: "Saved to recognition history.",
            entry: data
        });

    } catch (error) {
        console.error("Save history error:", error.message);

        return res.status(500).json({
            message: "Unable to save to recognition history."
        });
    }
});

module.exports = router;
