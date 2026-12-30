// Trail details shown in the app. The plants for each trail are chosen by
// the backend (backend/config/trails.js), 3 at random per game.

export const TRAILS = [
    {
        id: "ginger",
        title: "Ginger Garden",
        tagline: "Can you spot these plants?",
        description:
            "This one-hectare sanctuary houses over 550 species from the " +
            "ginger order (Zingiberales). Spanning four geographical zones, " +
            "it highlights species hailing from Asia, Africa and Tropical " +
            "America."
    },
    {
        id: "symphony",
        title: "Symphony Trail",
        tagline: "Can you spot these plants?",
        description:
            "Explore the area around Symphony Lake, home to the Symphony " +
            "Stage, water lilies and a variety of tropical plants waiting " +
            "to be discovered."
    }
];

export function getTrail(trailId) {
    return TRAILS.find((trail) => trail.id === trailId) || null;
}

// 178000 -> "2:58"
export function formatClock(milliseconds) {
    if (milliseconds == null) return "--:--";

    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = String(totalSeconds % 60).padStart(2, "0");

    return `${minutes}:${seconds}`;
}

// 403000 -> "6 mins 43 sec"
export function formatElapsed(milliseconds) {
    const totalSeconds = Math.max(0, Math.floor((milliseconds || 0) / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${minutes} ${minutes === 1 ? "min" : "mins"} ${seconds} sec`;
}
