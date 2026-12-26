
import { useState } from "react";
import {
    ShieldCheck,
    CheckCircle2,
    AlertTriangle,
    Info,
    BookOpen,
    RefreshCw,
    ExternalLink,
    ChevronDown
} from "lucide-react";

import { verifyStorycard } from "../services/verificationService";

import "../styles/platformManager/StorycardVerification.css";

export default function StorycardVerification({ item }) {

    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Similarity thresholds
    const HIGH_THRESHOLD = 0.70;
    const MIN_THRESHOLD = 0.50;

    async function handleVerify() {
        setLoading(true);
        setError("");
        setReport(null);

        try {
            const result = await verifyStorycard(item);
            setReport(result);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    // Select the highest-ranked reference
    const bestReference = report?.references?.[0] ?? null;

    // Get the highest similarity score
    const similarity = bestReference?.similarity ?? 0;

    // Determine relevance level
    const highRelevance =
        bestReference !== null &&
        similarity >= HIGH_THRESHOLD;

    const moderateRelevance =
        bestReference !== null &&
        similarity >= MIN_THRESHOLD &&
        similarity < HIGH_THRESHOLD;

    const insufficientEvidence =
        !bestReference ||
        similarity < MIN_THRESHOLD;

    // Only display sufficiently relevant evidence
    const showEvidence =
        highRelevance || moderateRelevance;

    // Determine status styling
    const statusClass = highRelevance
        ? "success"
        : moderateRelevance
            ? "warning"
            : "neutral";

    // Determine status label
    const statusLabel = highRelevance
        ? "Relevant evidence found"
        : moderateRelevance
            ? "Manual review required"
            : "Insufficient reference evidence";

    return (
        <section className="pm-diff-block sv-container">

            <div className="sv-header">

                <div className="sv-heading">
                    <ShieldCheck size={16} />

                    <span className="pm-diff-label">
                        Storycard Verification
                    </span>
                </div>

                <button
                    type="button"
                    className="pm-btn-secondary sv-button"
                    onClick={handleVerify}
                    disabled={loading}
                >
                    <RefreshCw size={13} />

                    {loading
                        ? "Verifying..."
                        : report
                            ? "Verify Again"
                            : "Verify Information"}
                </button>

            </div>

            {error && (
                <p className="sv-error" role="alert">
                    {error}
                </p>
            )}

            {report && (
                <div className="sv-report">

                    {/* Verification status */}

                    <div className={`sv-status ${statusClass}`}>

                        {highRelevance ? (
                            <CheckCircle2 size={19} />
                        ) : moderateRelevance ? (
                            <AlertTriangle size={19} />
                        ) : (
                            <Info size={19} />
                        )}

                        <span>{statusLabel}</span>

                    </div>

                    {/* Moderate relevance notice */}

                    {moderateRelevance && (
                        <p className="sv-review-message">
                            Some relevant information was found.
                            Additional verification is recommended.
                        </p>
                    )}

                    {/* Insufficient evidence notice */}

                    {insufficientEvidence && (
                        <p className="sv-review-message">
                            No sufficiently relevant information
                            was found in the current reference
                            knowledge base.
                        </p>
                    )}

                    {/* Most relevant evidence */}

                    {showEvidence && bestReference && (
                        <div className="sv-evidence">

                            <div className="sv-section-heading">
                                <BookOpen size={16} />
                                Most Relevant Evidence
                            </div>

                            <details
                                key={bestReference.id}
                                className="sv-source"
                                open
                            >
                                <summary>
                                    Reference: {bestReference.source}
                                </summary>

                                <div className="sv-source-content">

                                    <p>{bestReference.text}</p>

                                   

                                    <a
                                        href={bestReference.source_url}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        View original source
                                    </a>

                                </div>
                            </details>

                        </div>
                    )}

                    {/* Verification footer */}
                    
{/* Further Verification */}


{/* Further Verification Dropdown */}

<details className="sv-further-verification">

    <summary className="sv-research-summary">

        <div className="sv-research-heading">
            <ExternalLink size={16} />
            <span>Further Verification</span>
        </div>

        <ChevronDown
            size={18}
            className="sv-dropdown-arrow"
        />

    </summary>

    <div className="sv-research-content">

        <p className="sv-research-description">
            Refer to the following official sources
            for additional information.
        </p>

        <div className="sv-research-links">

            <a
                href="https://www.nparks.gov.sg/florafaunaweb"
                target="_blank"
                rel="noopener noreferrer"
                className="sv-research-link"
            >
                <div className="sv-research-info">
                    <strong>NParks Flora & Fauna Web</strong>

                    <span>
                        Botanical characteristics and species information
                    </span>
                </div>

                <ExternalLink size={14} />
            </a>

            <a
                href="https://www.nparks.gov.sg/sbg"
                target="_blank"
                rel="noopener noreferrer"
                className="sv-research-link"
            >
                <div className="sv-research-info">
                    <strong>Singapore Botanic Gardens</strong>

                    <span>
                        Garden landmarks, heritage and plant information
                    </span>
                </div>

                <ExternalLink size={14} />
            </a>

        </div>

    </div>

</details>


                    <div className="sv-footer">

                        <Info size={14} />

                        <span>
                            Verification assists your review.
                            Final decision remains with the
                            Platform Manager.
                        </span>

                    </div>

                </div>
            )}

        </section>
    );
}
