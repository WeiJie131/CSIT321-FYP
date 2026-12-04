import { supabase } from "../config/supabase";
import { API_URL } from "../config/api";

async function platformManagerRequest(endpoint, options = {}) {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
        throw error;
    }

    const accessToken = data.session?.access_token;

    if (!accessToken) {
        throw new Error("Your session has expired. Please log in again.");
    }

    const headers = new Headers(options.headers);
    headers.set("Authorization", `Bearer ${accessToken}`);
    headers.set("Accept", "application/json");

    const response = await fetch(`${API_URL}/api/platform-manager${endpoint}`, {
        ...options,
        headers
    });

    const result = await response.json().catch(() => null);

    if (!response.ok) {
        const requestError = new Error(
            result?.message || `Request failed (${response.status}).`
        );
        requestError.status = response.status;
        requestError.details = result;
        throw requestError;
    }

    if (!result) {
        throw new Error("Invalid response from the GardenLens server.");
    }

    return result;
}

export function getPlatformManagerDashboard() {
    return platformManagerRequest("/dashboard");
}

export function getPlatformManagerStorycards({
    search = "",
    category = "all",
    status = "all",
    page = 1,
    limit = 10,
    signal
} = {}) {
    const params = new URLSearchParams({
        search,
        category,
        status,
        page: String(page),
        limit: String(limit)
    });

    return platformManagerRequest(`/storycards?${params.toString()}`, { signal });
}

export function updateStorycardStatus(storycardId, publicationStatus) {
    return platformManagerRequest(
        `/storycards/${encodeURIComponent(storycardId)}/status`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ publication_status: publicationStatus })
        }
    );
}

export function getPlatformManagerContributions({
    status = "pending",
    actionType = "all",
    search = "",
    page = 1,
    limit = 10,
    signal
} = {}) {
    const params = new URLSearchParams({
        status,
        actionType,
        search,
        page: String(page),
        limit: String(limit)
    });

    return platformManagerRequest(`/contributions?${params.toString()}`, { signal });
}

export function approveContribution(contributionId) {
    return platformManagerRequest(
        `/contributions/${encodeURIComponent(contributionId)}/approve`,
        { method: "POST" }
    );
}

export function rejectContribution(contributionId, reason = "") {
    return platformManagerRequest(
        `/contributions/${encodeURIComponent(contributionId)}/reject`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reason: reason.trim() })
        }
    );
}

export function getPlatformManagerFeedback({
    status = "all",
    role = "all",
    page = 1,
    limit = 10,
    signal
} = {}) {
    const params = new URLSearchParams({
        status,
        role,
        page: String(page),
        limit: String(limit)
    });
    return platformManagerRequest(`/feedback?${params.toString()}`, { signal });
}

export function markFeedbackReviewed(feedbackId) {
    return platformManagerRequest(
        `/feedback/${encodeURIComponent(feedbackId)}/review`,
        { method: "POST" }
    );
}

export function getPlatformManagerActivityLogs({
    search = "",
    role = "all",
    activity = "all",
    startDate = "",
    endDate = "",
    page = 1,
    limit = 10,
    signal
} = {}) {
    const params = new URLSearchParams({
        search: search.trim(),
        role,
        activity,
        startDate,
        endDate,
        page: String(page),
        limit: String(limit)
    });

    return platformManagerRequest(`/activity-logs?${params.toString()}`, { signal });
}
