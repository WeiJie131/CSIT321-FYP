
const express = require("express");
const supabase = require("../config/supabase");
const requireActiveUser = require("../middleware/requireActiveUser");

const router = express.Router();


router.get("/search", requireActiveUser, async (req, res) => {
    try {
        const query = req.query.q;

        if (typeof query !== "string" || !query.trim()) {
            return res.json({ storycards: [] });
        }

        const searchText = query.trim();

        if (searchText.length > 80) {
            return res.status(400).json({
                message: "Search text is too long."
            });
        }

        const fields =
            "id, class_code, record_type, name, scientific_name, image_path";

        const searchPattern = `%${searchText}%`;

        const [nameResults, scientificResults] = await Promise.all([
            supabase
                .from("storycards")
                .select(fields)
                .eq("publication_status", "published")
                .ilike("name", searchPattern)
                .limit(20),

            supabase
                .from("storycards")
                .select(fields)
                .eq("publication_status", "published")
                .ilike("scientific_name", searchPattern)
                .limit(20)
        ]);

        if (nameResults.error) throw nameResults.error;
        if (scientificResults.error) throw scientificResults.error;

        const combined = [
            ...(nameResults.data || []),
            ...(scientificResults.data || [])
        ];

        const unique = [
            ...new Map(
                combined.map((item) => [item.id, item])
            ).values()
        ];

        unique.sort((a, b) => a.name.localeCompare(b.name));

        return res.json({
            storycards: unique.slice(0, 20)
        });

    } catch (error) {
        console.error("Storycard search error:", error.message);

        return res.status(500).json({
            message: "Unable to search storycards."
        });
    }
});


router.get("/by-class/:classCode", async (req, res) => {
    try {
        const { classCode } = req.params;

        if (!/^Z\d+\.\d+$/.test(classCode)) {
            return res.status(400).json({
                message: "Invalid recognition class code."
            });
        }

        const { data, error } = await supabase
            .from("storycards")
            .select(`
                id,
                class_code,
                record_type,
                architecture_type,
                name,
                scientific_name,
                location_in_garden,
                overview,
                flowers,
                fruit,
                foliage,
                geographic_origin,
                history,
                fun_facts,
                design_features,
                significance,
                plaque_information,
                image_path
            `)
            .eq("class_code", classCode)
            .eq("publication_status", "published")
            .maybeSingle();

        if (error) {
            throw error;
        }

        if (!data) {
            return res.status(404).json({
                message: "No published storycard found."
            });
        }

        return res.json({ storycard: data });

    } catch (error) {
        console.error("Storycard lookup error:", error.message);

        return res.status(500).json({
            message: "Unable to retrieve storycard."
        });
    }
});


router.get("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid storycard ID."
            });
        }

        const { data, error } = await supabase
            .from("storycards")
            .select(`
                id,
                class_code,
                record_type,
                architecture_type,
                name,
                scientific_name,
                location_in_garden,
                overview,
                flowers,
                fruit,
                foliage,
                geographic_origin,
                history,
                fun_facts,
                design_features,
                significance,
                plaque_information,
                image_path
            `)
            .eq("id", id)
            .eq("publication_status", "published")
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            return res.status(404).json({
                message: "Published storycard not found."
            });
        }

        return res.json({ storycard: data });

    } catch (error) {
        console.error("Storycard details error:", error.message);

        return res.status(500).json({
            message: "Unable to retrieve storycard."
        });
    }
});


module.exports = router;
