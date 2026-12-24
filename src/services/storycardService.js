
import { API_URL } from "../config/api";
import { supabase } from "../config/supabase";

function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesWordPrefix(value, query) {
    if (typeof value !== "string" || !value.trim()) {
        return false;
    }

    const pattern = new RegExp(`(?:^|[\\s\\-–—(/])${escapeRegExp(query)}`, "i");
    return pattern.test(value.trim());
}

function getSearchRank(storycard, query) {
    const lowerQuery = query.toLowerCase();
    const name = (storycard.name || "").trim();
    const scientificName = (storycard.scientific_name || "").trim();

    if (name.toLowerCase().startsWith(lowerQuery)) return 0;
    if (matchesWordPrefix(name, query)) return 1;
    if (scientificName.toLowerCase().startsWith(lowerQuery)) return 2;
    if (matchesWordPrefix(scientificName, query)) return 3;
    return 4;
}

export async function searchStorycards(query, signal) {
    const searchText = query.trim();

    if (!searchText) {
        return [];
    }

    const { data, error: sessionError } =
        await supabase.auth.getSession();

    if (sessionError || !data.session) {
        throw new Error("Please log in to search storycards.");
    }

    const response = await fetch(
        `${API_URL}/api/storycards/search?q=${encodeURIComponent(searchText)}`,
        {
            cache: "no-store",
            headers: {
                Authorization: `Bearer ${data.session.access_token}`
            },
            signal
        }
    );

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.message || "Unable to search storycards."
        );
    }

    const matches = (result.storycards || []).filter(
        (item) =>
            (item.publication_status === undefined ||
                item.publication_status === "published") &&
            (matchesWordPrefix(item.name, searchText) ||
                matchesWordPrefix(item.scientific_name, searchText))
    );

    matches.sort((a, b) => {
        const rankDiff =
            getSearchRank(a, searchText) - getSearchRank(b, searchText);

        if (rankDiff !== 0) {
            return rankDiff;
        }

        return (a.name || "").localeCompare(b.name || "");
    });

    return matches;
}

export async function getStorycardById(id, signal) {
    const response = await fetch(
        `${API_URL}/api/storycards/${encodeURIComponent(id)}`,
        { signal }
    );

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.message || "Unable to retrieve storycard."
        );
    }

    return result.storycard;
}

export function getStorycardImageUrl(imagePath) {
  if (!imagePath) {
    return null;
  }

  const cleanPath = imagePath.trim();

  const { data } = supabase.storage
    .from("Storycard-images")
    .getPublicUrl(cleanPath);

  return data.publicUrl;
}

// Retrieve all recorded locations of a storycard
export async function getStorycardLocations(id, signal) {
    const response = await fetch(
        `${API_URL}/api/storycards/${encodeURIComponent(id)}/locations`,
        { signal }
    );

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.message || "Unable to retrieve storycard locations."
        );
    }

    return result.locations || [];
}

export async function getNearbyStorycardLocations(id, signal) {
    const response = await fetch(
        `${API_URL}/api/storycards/${encodeURIComponent(id)}/nearby`,
        { signal }
    );

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.message || "Unable to retrieve nearby plants."
        );
    }

    return result.locations || [];
}