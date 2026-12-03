const express = require("express");
const supabase = require("../config/supabase");
const requireActiveUser = require("../middleware/requireActiveUser");

const router = express.Router();


// Convert a route or body value into a valid storycard ID
function parseStorycardId(value) {
    const id = Number(value);

    return Number.isSafeInteger(id) && id > 0 ? id : null;
}


// List the logged-in user's favourites (newest first)
router.get("/", requireActiveUser, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("favourites")
            .select(`
                id,
                storycard_id,
                created_at,
                storycards (
                    id,
                    name,
                    scientific_name,
                    record_type,
                    image_path,
                    publication_status
                )
            `)
            .eq("user_id", req.user.id)
            .order("created_at", { ascending: false });

        if (error) throw error;

        // Hide storycards that have since been unpublished
        const favourites = (data || []).filter(
            (item) => item.storycards?.publication_status === "published"
        );

        return res.json({ favourites });

    } catch (error) {
        console.error("Retrieve favourites error:", error.message);

        return res.status(500).json({
            message: "Unable to load your favourites."
        });
    }
});


// Check whether one storycard is saved
router.get("/:storycardId", requireActiveUser, async (req, res) => {
    try {
        const storycardId = parseStorycardId(req.params.storycardId);

        if (!storycardId) {
            return res.status(400).json({
                message: "Invalid storycard ID."
            });
        }

        const { data, error } = await supabase
            .from("favourites")
            .select("id")
            .eq("user_id", req.user.id)
            .eq("storycard_id", storycardId)
            .maybeSingle();

        if (error) throw error;

        return res.json({ saved: Boolean(data) });

    } catch (error) {
        console.error("Check favourite error:", error.message);

        return res.status(500).json({
            message: "Unable to check this favourite."
        });
    }
});


// Save a storycard to favourites
router.post("/", requireActiveUser, async (req, res) => {
    try {
        const storycardId = parseStorycardId(req.body?.storycardId);

        if (!storycardId) {
            return res.status(400).json({
                message: "Invalid storycard ID."
            });
        }

        // Only published storycards can be saved
        const { data: storycard, error: storycardError } =
            await supabase
                .from("storycards")
                .select("id")
                .eq("id", storycardId)
                .eq("publication_status", "published")
                .maybeSingle();

        if (storycardError) throw storycardError;

        if (!storycard) {
            return res.status(404).json({
                message: "Published storycard not found."
            });
        }

        // Saving twice is harmless: keep the existing row
        const { error } = await supabase
            .from("favourites")
            .upsert(
                {
                    user_id: req.user.id,
                    storycard_id: storycardId
                },
                {
                    onConflict: "user_id,storycard_id",
                    ignoreDuplicates: true
                }
            );

        if (error) throw error;

        return res.status(201).json({
            message: "Saved to favourites.",
            saved: true
        });

    } catch (error) {
        console.error("Save favourite error:", error.message);

        return res.status(500).json({
            message: "Unable to save to favourites."
        });
    }
});


// Remove a storycard from favourites
router.delete("/:storycardId", requireActiveUser, async (req, res) => {
    try {
        const storycardId = parseStorycardId(req.params.storycardId);

        if (!storycardId) {
            return res.status(400).json({
                message: "Invalid storycard ID."
            });
        }

        const { error } = await supabase
            .from("favourites")
            .delete()
            .eq("user_id", req.user.id)
            .eq("storycard_id", storycardId);

        if (error) throw error;

        return res.json({
            message: "Removed from favourites.",
            saved: false
        });

    } catch (error) {
        console.error("Remove favourite error:", error.message);

        return res.status(500).json({
            message: "Unable to remove from favourites."
        });
    }
});

module.exports = router;
