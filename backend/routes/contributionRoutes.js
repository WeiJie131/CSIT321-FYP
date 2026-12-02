
const express = require("express");
const supabase = require("../config/supabase");
const requireActiveUser = require("../middleware/requireActiveUser");

const router = express.Router();

// Sections that can be suggested for editing
const sharedSections = [
    "overview",
    "history",
    "fun_facts",
    "location_in_garden"
];

const plantSections = [
    "flowers",
    "fruit",
    "foliage",
    "geographic_origin"
];


 // Retrieve the logged-in Plant Enthusiast's contributions
router.get("/mine", requireActiveUser, async (req, res) => {
    try {
        // Only Plant Enthusiasts can access this page
        if (req.user.role !== "plant_enthusiast") {
            return res.status(403).json({
                message: "Plant Enthusiast access is required."
            });
        }

        // Retrieve only contributions submitted by this user
        const { data, error } = await supabase
            .from("contributions")
            .select(`
                id,
                storycard_id,
                section_name,
                original_text,
                proposed_text,
                reference_url,
                status,
                created_at,
                reviewed_at,
                rejection_reason,
                storycards (
                    name,
                    class_code
                )
            `)
            .eq("submitted_by", req.user.id)
            .order("created_at", { ascending: false });

        if (error) throw error;

        return res.json({
            contributions: data || []
        });

    } catch (error) {
        console.error("Retrieve contributions error:", error.message);

        return res.status(500).json({
            message: "Unable to retrieve contributions."
        });
    }
});

// Submit a new contribution
router.post("/", requireActiveUser, async (req, res) => {
    try {
        // Only approved Plant Enthusiasts can submit suggestions
        if (req.user.role !== "plant_enthusiast") {
            return res.status(403).json({
                message: "Plant Enthusiast access is required."
            });
        }

        const {
            storycardId,
            sectionName,
            proposedText,
            referenceUrl
        } = req.body || {};

        // Validate required information
        if (
            !Number.isSafeInteger(storycardId) ||
            storycardId <= 0 ||
            typeof sectionName !== "string" ||
            typeof proposedText !== "string" ||
            !proposedText.trim() ||
            proposedText.length > 10000
        ) {
            return res.status(400).json({
                message: "Invalid contribution details."
            });
        }

        // Validate optional reference URL
        let cleanReference = null;

        if (referenceUrl != null && referenceUrl !== "") {
            if (
                typeof referenceUrl !== "string" ||
                referenceUrl.length > 2000
            ) {
                return res.status(400).json({
                    message: "Invalid reference URL."
                });
            }

            try {
                const url = new URL(referenceUrl.trim());

                if (!["https:", "http:"].includes(url.protocol)) {
                    throw new Error("Unsupported URL");
                }

                cleanReference = url.toString();
            } catch {
                return res.status(400).json({
                    message: "Please provide a valid website URL."
                });
            }
        }

        // Retrieve the storycard from Supabase
        const { data: storycard, error: storycardError } =
            await supabase
                .from("storycards")
                .select("*")
                .eq("id", storycardId)
                .eq("publication_status", "published")
                .maybeSingle();

        if (storycardError) throw storycardError;

        if (!storycard) {
            return res.status(404).json({
                message: "Published storycard not found."
            });
        }

        if (storycard.record_type !== "plant") {
            return res.status(403).json({
                message: "Plant Enthusiasts can only suggest edits to plant storycards."
            });
        }

        const allowedSections = [
            ...sharedSections,
            ...plantSections
        ];

        if (!allowedSections.includes(sectionName)) {
            return res.status(400).json({
                message: "This storycard section cannot be edited."
            });
        }

        // Store suggestion without updating published information
        const { data: contribution, error } = await supabase
            .from("contributions")
            .insert({
                storycard_id: storycard.id,
                submitted_by: req.user.id,
                section_name: sectionName,
                original_text: storycard[sectionName] ?? null,
                proposed_text: proposedText.trim(),
                reference_url: cleanReference,
                status: "pending"
            })
            .select("id, storycard_id, section_name, status, created_at")
            .single();

        if (error) throw error;

        return res.status(201).json({
            message: "Your suggestion has been submitted for review.",
            contribution
        });

    } catch (error) {
        console.error("Contribution submission error:", error.message);

        return res.status(500).json({
            message: "Unable to submit your suggestion."
        });
    }
});

module.exports = router;
