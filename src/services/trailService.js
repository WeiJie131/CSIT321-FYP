import { authRequest } from "./authRequest";

// Start a new game: the server picks 3 random plants from the trail
export async function startTrail(trailId) {
    const result = await authRequest("/api/trails/start", {
        method: "POST",
        body: { trailId }
    });

    return result.session;
}

export async function getTrailSession(sessionId) {
    const result = await authRequest(
        `/api/trails/sessions/${encodeURIComponent(sessionId)}`
    );

    return result.session;
}

// Tell the server a plant was found by the camera.
// Returns { result, session } where result is one of:
// "found", "completed", "already_found", "already_completed", "not_a_target"
export async function recordFoundPlant(sessionId, classCode) {
    return authRequest(
        `/api/trails/sessions/${encodeURIComponent(sessionId)}/found`,
        {
            method: "POST",
            body: { classCode }
        }
    );
}

export async function getLeaderboard(trailId) {
    return authRequest(
        `/api/trails/${encodeURIComponent(trailId)}/leaderboard`
    );
}
