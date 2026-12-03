import { API_URL } from "../config/api";
import { supabase } from "../config/supabase";

// Send a request to the backend as the logged-in user.
// Throws an Error with the backend's message when something goes wrong.
export async function authRequest(path, options = {}) {
    const { data, error: sessionError } =
        await supabase.auth.getSession();

    if (sessionError || !data.session) {
        throw new Error("Please log in to continue.");
    }

    const { body, ...rest } = options;

    const response = await fetch(`${API_URL}${path}`, {
        ...rest,
        headers: {
            ...(body ? { "Content-Type": "application/json" } : {}),
            Authorization: `Bearer ${data.session.access_token}`,
            ...rest.headers
        },
        body: body ? JSON.stringify(body) : undefined
    });

    let result = {};

    try {
        result = await response.json();
    } catch {
        // Some errors (e.g. server offline) have no JSON body
    }

    if (!response.ok) {
        throw new Error(result.message || "Something went wrong. Please try again.");
    }

    return result;
}
