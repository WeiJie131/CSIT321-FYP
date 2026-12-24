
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

// Retrieve all recorded locations for a storycard
router.get("/:id/locations", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid storycard ID."
            });
        }

        // Check that the storycard exists and is published
        const { data: storycard, error: storycardError } = await supabase
            .from("storycards")
            .select("id, name, record_type")
            .eq("id", id)
            .eq("publication_status", "published")
            .maybeSingle();

        if (storycardError) throw storycardError;

        if (!storycard) {
            return res.status(404).json({
                message: "Published storycard not found."
            });
        }

        // Retrieve all locations belonging to the storycard
        const { data: locations, error: locationsError } = await supabase
            .from("storycard_locations")
            .select(`
                id,
                storycard_id,
                specimen_number,
                latitude,
                longitude
            `)
            .eq("storycard_id", id)
            .order("specimen_number", { ascending: true });

        if (locationsError) throw locationsError;

        return res.json({
            storycard,
            locations: locations || []
        });

    } catch (error) {
        console.error("Storycard locations error:", error.message);

        return res.status(500).json({
            message: "Unable to retrieve storycard locations."
        });
    }
});

function getDistanceInMetres(lat1, lon1, lat2, lon2) {
    const earthRadius = 6371000;
    const toRadians = degrees => degrees * Math.PI / 180;

    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(dLon / 2) ** 2;

    return 2 * earthRadius *
        Math.asin(Math.min(1, Math.sqrt(a)));
}

// Retrieve nearby plant specimens within 250 metres
router.get("/:id/nearby", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const radius = 250;

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid storycard ID."
            });
        }

        // Retrieve locations of the selected published storycard
        const { data: selectedLocations, error: selectedError } =
            await supabase
                .from("storycard_locations")
                .select(`
                    latitude,
                    longitude,
                    storycards!inner(publication_status)
                `)
                .eq("storycard_id", id)
                .eq("storycards.publication_status", "published");

        if (selectedError) throw selectedError;

        if (!selectedLocations.length) {
            return res.json({ locations: [] });
        }

        // Limit the initial search to the surrounding area
        const latitudes = selectedLocations.map(
            location => location.latitude
        );

        const longitudes = selectedLocations.map(
            location => location.longitude
        );

        const margin = 0.003;

        const { data: otherLocations, error: nearbyError } =
            await supabase
                .from("storycard_locations")
                .select(`
                    id,
                    storycard_id,
                    specimen_number,
                    latitude,
                    longitude,
                    storycards!inner(
                        name,
                        record_type,
                        publication_status
                    )
                `)
                .neq("storycard_id", id)
                .eq("storycards.record_type", "plant")
                .eq("storycards.publication_status", "published")
                .gte("latitude", Math.min(...latitudes) - margin)
                .lte("latitude", Math.max(...latitudes) + margin)
                .gte("longitude", Math.min(...longitudes) - margin)
                .lte("longitude", Math.max(...longitudes) + margin);

        if (nearbyError) throw nearbyError;

        // Find the distance from each nearby plant
        // to the closest selected specimen
        const nearbyLocations = otherLocations
            .map(location => {
                const distance = Math.min(
                    ...selectedLocations.map(selected =>
                        getDistanceInMetres(
                            selected.latitude,
                            selected.longitude,
                            location.latitude,
                            location.longitude
                        )
                    )
                );

                return {
                    id: location.id,
                    storycard_id: location.storycard_id,
                    specimen_number: location.specimen_number,
                    latitude: location.latitude,
                    longitude: location.longitude,
                    name: location.storycards.name,
                    distance
                };
            })
            .filter(location => location.distance <= radius)
            .sort((a, b) => a.distance - b.distance)
            .map(location => ({
                ...location,
                distance: Math.round(location.distance)
            }));

        return res.json({
            locations: nearbyLocations
        });

    } catch (error) {
        console.error("Nearby plants error:", error.message);

        return res.status(500).json({
            message: "Unable to retrieve nearby plants."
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
