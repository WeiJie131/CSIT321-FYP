
import { API_URL } from "../config/api";
import { supabase } from "../config/supabase";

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

    return result.storycards || [];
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