import { useEffect, useState } from "react";
import { Bookmark } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import {
    addFavourite,
    isFavourite,
    removeFavourite
} from "../services/favouriteService";

import "../styles/BookmarkButton.css";

// Bookmark toggle for a storycard.
// Press once to save to Favourites, press again to remove.
// Only shown to logged-in users.
function BookmarkButton({ storycardId, className = "" }) {
    const { user, profile } = useAuth();

    const [saved, setSaved] = useState(false);
    // ID of the storycard whose saved status has been checked
    const [checkedId, setCheckedId] = useState(null);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");

    const loggedIn = Boolean(user) && profile?.account_status === "active";
    const checking = checkedId !== storycardId;

    // Find out whether this storycard is already saved
    useEffect(() => {
        if (!loggedIn || !storycardId) return;

        let active = true;

        isFavourite(storycardId)
            .then((result) => {
                if (active) setSaved(result);
            })
            .catch(() => {
                // Leave the icon unsaved if the check fails
                if (active) setSaved(false);
            })
            .finally(() => {
                if (active) setCheckedId(storycardId);
            });

        return () => {
            active = false;
        };
    }, [loggedIn, storycardId]);

    // Hide the short confirmation message after a moment
    useEffect(() => {
        if (!message) return;

        const timer = setTimeout(() => setMessage(""), 2000);

        return () => clearTimeout(timer);
    }, [message]);

    if (!loggedIn || !storycardId) {
        return null;
    }

    async function toggleBookmark(event) {
        // Stop the storycard sheet from treating the tap as a swipe
        event.stopPropagation();

        if (busy || checking) return;

        const nextSaved = !saved;

        // Update the icon straight away, undo if the request fails
        setSaved(nextSaved);
        setBusy(true);

        try {
            if (nextSaved) {
                await addFavourite(storycardId);
                setMessage("Saved to Favourites");
            } else {
                await removeFavourite(storycardId);
                setMessage("Removed from Favourites");
            }
        } catch (error) {
            setSaved(!nextSaved);
            setMessage(error.message || "Please try again.");
        } finally {
            setBusy(false);
        }
    }

    const label = saved ? "Remove from Favourites" : "Save to Favourites";

    return (
        <span className={`bookmark-wrapper ${className}`}>
            <button
                type="button"
                className={`bookmark-button ${saved ? "saved" : ""}`}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={toggleBookmark}
                disabled={checking}
                aria-pressed={saved}
                aria-label={label}
                title={label}
            >
                <Bookmark
                    size={20}
                    strokeWidth={1.8}
                    fill={saved ? "currentColor" : "none"}
                />
            </button>

            {message && (
                <span className="bookmark-message" role="status">
                    {message}
                </span>
            )}
        </span>
    );
}

export default BookmarkButton;
