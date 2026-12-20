import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Share2, Download, X } from "lucide-react";

import {
    generateStorycardImage,
    downloadStorycard,
    canShareStorycard,
    shareStorycard
} from "../utils/shareStorycard";

import "../styles/ShareStorycard.css";

function ShareStorycard({ storycard, image }) {
    const [isOpen, setIsOpen] = useState(false);
    const format = "standard";

    const [file, setFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState("");

    const [generating, setGenerating] = useState(false);
    const [sharing, setSharing] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Generate the image when the modal opens
    // or when the selected format changes.
    useEffect(() => {
        if (!isOpen || !storycard) {
            return;
        }

        let cancelled = false;
        let objectUrl = "";

        async function prepareImage() {
            setGenerating(true);
            setError("");
            setMessage("");
            setFile(null);
            setPreviewUrl("");

            try {
                const generatedFile =
                    await generateStorycardImage({
                        storycard,
                        image,
                        format
                    });

                if (cancelled) {
                    return;
                }

                objectUrl =
                    URL.createObjectURL(generatedFile);

                setFile(generatedFile);
                setPreviewUrl(objectUrl);
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.message ||
                        "Unable to generate storycard image."
                    );
                }
            } finally {
                if (!cancelled) {
                    setGenerating(false);
                }
            }
        }

        prepareImage();

        return () => {
            cancelled = true;

            if (objectUrl) {
                URL.revokeObjectURL(objectUrl);
            }
        };
    }, [isOpen, format, storycard, image]);

    // Prevent background scrolling while the modal is open.
    // Allow the Escape key to close the modal.
    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = "hidden";

        function handleKeyDown(event) {
            if (event.key === "Escape") {
                setIsOpen(false);
            }
        }

        document.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            document.body.style.overflow =
                previousOverflow;

            document.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [isOpen]);

    function openModal() {
        setError("");
        setMessage("");
        setIsOpen(true);
    }

    function closeModal() {
        setIsOpen(false);
    }

    async function handleShare() {
        if (!file || sharing) {
            return;
        }

        setSharing(true);
        setError("");
        setMessage("");

        try {
            const supported = await shareStorycard(file);

            if (!supported) {
                setMessage(
                    "Image sharing is not supported by this browser. " +
                    "Please save the image and upload it to your preferred app."
                );
            }
        } catch (err) {
            // Closing the native share menu is not an error.
            if (err.name !== "AbortError") {
                setError(
                    "Unable to share the image. " +
                    "Please use Save Image instead."
                );
            }
        } finally {
            setSharing(false);
        }
    }

    function handleDownload() {
        if (!file) {
            return;
        }

        downloadStorycard(file);

        setMessage(
            "Image download started. You can upload it " +
            "to WhatsApp, Instagram or Facebook."
        );
    }

    if (!storycard) {
        return null;
    }

    const shareSupported = canShareStorycard(file);

    return (
        <>
            <button
                type="button"
                className="gl-share-storycard-button"
                onClick={openModal}
            >
                <Share2 size={20} />

                <span>Share this Storycard</span>
            </button>

            {isOpen && createPortal(
                <div
                    className="gl-share-overlay"
                    onClick={closeModal}
                >
                    <section
                        className="gl-share-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="gl-share-title"
                        onClick={(event) =>
                            event.stopPropagation()
                        }
                    >
                        <div className="gl-share-header">
                            <h2 id="gl-share-title">
                                Share this Storycard
                            </h2>

                            <button
                                type="button"
                                className="gl-share-close"
                                onClick={closeModal}
                                aria-label="Close sharing window"
                                autoFocus
                            >
                                <X size={23} />
                            </button>
                        </div>

                        <p className="gl-share-description">
                            Share your discovery with friends
                            and family.
                        </p>

                        <div className="gl-share-preview">
                            {generating ? (
                                <p role="status">
                                    Generating storycard...
                                </p>
                            ) : previewUrl ? (
                                <img
                                    src={previewUrl}
                                    alt={
                                        `Shareable storycard for ${storycard.name}`
                                    }
                                    className={
                                        format === "story"
                                            ? "gl-share-image story"
                                            : "gl-share-image standard"
                                    }
                                />
                            ) : (
                                <p>Preview unavailable.</p>
                            )}
                        </div>

                  
                        {error && (
                            <p
                                className="gl-share-error"
                                role="alert"
                            >
                                {error}
                            </p>
                        )}

                        {message && (
                            <p
                                className="gl-share-message"
                                role="status"
                            >
                                {message}
                            </p>
                        )}

                        <div className="gl-share-actions">
                            <button
                                type="button"
                                className="gl-share-primary"
                                onClick={handleShare}
                                disabled={
                                    generating ||
                                    sharing ||
                                    !file ||
                                    !shareSupported
                                }
                            >
                                <Share2 size={19} />

                                {sharing
                                    ? "Sharing..."
                                    : "Share Image"}
                            </button>

                            <button
                                type="button"
                                className="gl-share-secondary"
                                onClick={handleDownload}
                                disabled={
                                    generating ||
                                    sharing ||
                                    !file
                                }
                            >
                                <Download size={19} />

                                Save Image
                            </button>
                        </div>

                    </section>
                </div>,
                document.body
            )}
        </>
    );
}

export default ShareStorycard;