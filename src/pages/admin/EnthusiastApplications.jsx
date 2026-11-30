
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    ArrowLeft,
    Search,
    RefreshCw,
    UserRound,
    Check,
    X,
    FileText,
    ExternalLink,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    AlertCircle,
    CheckCircle
} from "lucide-react";

import {
    getEnthusiastApplications,
    getApplicationDocument,
    approveEnthusiastApplication,
    rejectEnthusiastApplication,
    retryApplicationAccountDeletion
} from "../../services/adminService";

import "../../styles/admin/EnthusiastApplications.css";


const PAGE_SIZE = 10;

const APPLICATION_TABS = [
    {
        value: "pending",
        label: "Pending"
    },
    {
        value: "approved",
        label: "Approved"
    },
    {
        value: "rejected",
        label: "Rejected"
    }
];


// Format dates using Singapore time
function formatDate(date) {

    if (!date) return "Not available";

    return new Intl.DateTimeFormat("en-SG", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Singapore"
    }).format(new Date(date));
}


// Capitalise status labels
function formatLabel(value) {

    if (!value) return "Not available";

    return value
        .replaceAll("_", " ")
        .replace(/\b\w/g, character =>
            character.toUpperCase()
        );
}


export default function EnthusiastApplications() {

    const navigate = useNavigate();

    const [applications, setApplications] = useState([]);

    const [counts, setCounts] = useState({
        pending: 0,
        approved: 0,
        rejected: 0
    });

    const [status, setStatus] = useState("pending");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    const [pagination, setPagination] = useState({
        totalApplications: 0,
        totalPages: 0
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);

    // Application review popup
    const [reviewModal, setReviewModal] = useState(null);
    const [reason, setReason] = useState("");
    const [reviewError, setReviewError] = useState("");
    const [reviewing, setReviewing] = useState(false);

    // Supporting document loading state
    const [openingDocument, setOpeningDocument] =
        useState(null);

    const [documentError, setDocumentError] =
        useState("");

    const [retryingDeletion, setRetryingDeletion] = useState(null);

    const [deletionError, setDeletionError] = useState("");

    const reviewDialogRef = useRef(null);


    
    // Retrieve applications
    

    useEffect(() => {

        const controller = new AbortController();

        let active = true;

        async function loadApplications() {

            setLoading(true);
            setError("");

            try {

                const result =
                    await getEnthusiastApplications({
                        search: search.trim(),
                        status,
                        page,
                        limit: PAGE_SIZE,
                        signal: controller.signal
                    });

                if (!active) return;

                // Return to the last available page
                // if the current page becomes empty
                const lastPage = Math.max(
                    1,
                    result.pagination.totalPages
                );

                if (page > lastPage) {
                    setPage(lastPage);
                    return;
                }

                setApplications(result.applications);
                setCounts(result.counts);
                setPagination(result.pagination);

            } catch (err) {

                if (
                    !active ||
                    err.name === "AbortError"
                ) {
                    return;
                }

                setApplications([]);

                setError(
                    err.message ||
                    "Unable to retrieve applications."
                );

            } finally {

                if (active) {
                    setLoading(false);
                }
            }
        }

        setLoading(true);

        // Debounce search requests
        const timer = setTimeout(
            loadApplications,
            350
        );

        return () => {

            active = false;

            clearTimeout(timer);

            controller.abort();
        };

    }, [
        search,
        status,
        page,
        refreshKey
    ]);


    // Automatically dismiss success messages
    useEffect(() => {

        if (!success) return;

        const timer = setTimeout(() => {
            setSuccess("");
        }, 5000);

        return () => clearTimeout(timer);

    }, [success]);


    // Open or close the native confirmation dialog
    useEffect(() => {

        const dialog = reviewDialogRef.current;

        if (!dialog) return;

        if (reviewModal && !dialog.open) {
            dialog.showModal();
        }

        if (!reviewModal && dialog.open) {
            dialog.close();
        }

    }, [reviewModal]);


    
    // Search and filtering
    

    function handleSearch(event) {

        setSearch(event.target.value);
        setPage(1);
        setDocumentError("");
    }


    function handleStatusChange(newStatus) {

        setStatus(newStatus);
        setPage(1);
        setDocumentError("");
    }


    function refreshApplications() {

        setDocumentError("");

        setRefreshKey(previous => previous + 1);
    }


    
    // Supporting document
    

    async function handleViewDocument(application) {

        if (openingDocument) return;

        setDocumentError("");

        // Open the tab immediately to avoid
        // mobile browser popup restrictions
        const documentWindow = window.open(
            "about:blank",
            "_blank"
        );

        if (!documentWindow) {

            setDocumentError(
                "Please allow popups to view the supporting document."
            );

            return;
        }

        documentWindow.opener = null;

        setOpeningDocument(
            application.application_id
        );

        try {

            const result =
                await getApplicationDocument(
                    application.application_id
                );

            if (!result.signedUrl) {
                throw new Error(
                    "Supporting document is unavailable."
                );
            }

            if (!documentWindow.closed) {

                documentWindow.location.replace(
                    result.signedUrl
                );
            }

        } catch (err) {

            if (!documentWindow.closed) {
                documentWindow.close();
            }

            setDocumentError(
                err.message ||
                "Unable to open supporting document."
            );

        } finally {

            setOpeningDocument(null);
        }
    }


    
    // Open approval or rejection popup
    

    function openReviewModal(
        application,
        decision
    ) {

        setReason("");
        setReviewError("");
        setSuccess("");

        setReviewModal({
            application,
            decision
        });
    }


    function closeReviewModal() {

        if (reviewing) return;

        setReviewModal(null);
        setReason("");
        setReviewError("");
    }


    
    // Confirm application review
    

    async function handleConfirmReview(event) {

        event.preventDefault();

        if (!reviewModal || reviewing) return;

        setReviewError("");

        const trimmedReason = reason.trim();

        const {
            application,
            decision
        } = reviewModal;

        // Rejection reason is compulsory
        if (
            decision === "reject" &&
            !trimmedReason
        ) {

            setReviewError(
                "Please provide a reason for rejecting this application."
            );

            return;
        }

        if (trimmedReason.length > 1000) {

            setReviewError(
                "The reason must not exceed 1000 characters."
            );

            return;
        }

        setReviewing(true);

        try {

            let result;

            if (decision === "approve") {

                result =
                    await approveEnthusiastApplication(
                        application.application_id,
                        trimmedReason
                    );

            } else {

                result =
                    await rejectEnthusiastApplication(
                        application.application_id,
                        trimmedReason
                    );
            }

            setSuccess(result.message);

            setReviewModal(null);
            setReason("");

            // Remove reviewed application immediately
            setApplications(previous =>
                previous.filter(item =>
                    item.application_id !==
                    application.application_id
                )
            );

            // Refresh applications and tab counts
            setRefreshKey(previous => previous + 1);

        } catch (err) {

            setReviewError(
                err.message ||
                "Unable to review this application."
            );

        } finally {

            setReviewing(false);
        }
    }

    async function handleRetryDeletion(application) {

        if (retryingDeletion) return;

        const confirmed = window.confirm(
            `Retry deletion of the original account for ${application.full_name}?`
        );

        if (!confirmed) return;

        setRetryingDeletion(application.application_id);

        setDeletionError("");

        setSuccess("");

        try {

            const result =
                await retryApplicationAccountDeletion(
                    application.application_id
                );

            setApplications(previousApplications =>
                previousApplications.map(item =>

                    item.application_id === application.application_id

                        ? {
                            ...item,
                            account_deleted_at: result.account_deleted_at,
                            cleanup_pending: false,
                            account_status: "deleted"
                        }

                        : item

                )
            );

            setSuccess(result.message);

            setRefreshKey(previous => previous + 1);

        } catch (error) {

            setDeletionError(
                error.message ||
                "Unable to delete the original account. Please try again."
            );

        } finally {

            setRetryingDeletion(null);

        }

    }


    const isRejecting =
        reviewModal?.decision === "reject";


    return (

        <div className="enthusiast-applications-page">

            <main className="ea-content">

                {/* Page header */}

                <header className="ea-header">

                    <button
                        type="button"
                        className="ea-back-button"
                        onClick={() => navigate("/admin")}
                        aria-label="Back to Admin Dashboard"
                    >
                        <ArrowLeft size={25} />
                    </button>

                    <div className="ea-heading">

                        <h1>
                            Plant Enthusiast Applications
                        </h1>

                        <p>
                            Review and manage applications
                        </p>

                    </div>

                    <button
                        type="button"
                        className="ea-refresh-button"
                        onClick={refreshApplications}
                        disabled={loading}
                        aria-label="Refresh applications"
                    >
                        <RefreshCw
                            size={21}
                            className={
                                loading
                                    ? "ea-spinning"
                                    : ""
                            }
                        />
                    </button>

                </header>


                {/* Success message */}

                {success && (

                    <div
                        className="ea-success-message"
                        role="status"
                    >

                        <CheckCircle size={20} />

                        <span>{success}</span>

                        <button
                            type="button"
                            onClick={() => setSuccess("")}
                            aria-label="Dismiss message"
                        >
                            <X size={18} />
                        </button>

                    </div>
                )}


                {/* Applications panel */}

                <section className="ea-panel">

                    {/* Application status tabs */}

                    <div
                        className="ea-tabs"
                        aria-label="Application status filters"
                    >

                        {APPLICATION_TABS.map(tab => (

                            <button
                                key={tab.value}
                                type="button"
                                className={
                                    `ea-tab ${status === tab.value
                                        ? "ea-tab-active"
                                        : ""
                                    }`
                                }
                                aria-pressed={
                                    status === tab.value
                                }
                                onClick={() =>
                                    handleStatusChange(
                                        tab.value
                                    )
                                }
                            >

                                {tab.label}

                                <span>
                                    ({counts[tab.value]})
                                </span>

                            </button>
                        ))}

                    </div>


                    {/* Search bar */}

                    <div className="ea-search">

                        <Search size={19} />

                        <input
                            type="search"
                            value={search}
                            onChange={handleSearch}
                            placeholder="Search name or email"
                            aria-label="Search applications"
                            maxLength={200}
                        />

                        {search && (

                            <button
                                type="button"
                                onClick={() => {
                                    setSearch("");
                                    setPage(1);
                                }}
                                aria-label="Clear search"
                            >
                                <X size={18} />
                            </button>
                        )}

                    </div>


                    {/* Supporting document error */}

                    {documentError && (

                        <div
                            className="ea-error-message"
                            role="alert"
                        >
                            <AlertCircle size={18} />

                            <span>
                                {documentError}
                            </span>
                        </div>
                    )}


                    {/* Account deletion error */}
                    {deletionError && (
                        <div className="ea-deletion-error" role="alert">
                            <AlertCircle size={18} />
                            <span>{deletionError}</span>
                        </div>
                    )}

                    {/* Loading state */}

                    {loading && (

                        <div
                            className="ea-empty-state"
                            role="status"
                        >

                            <RefreshCw
                                size={30}
                                className="ea-spinning"
                            />

                            <p>
                                Loading applications...
                            </p>

                        </div>
                    )}


                    {/* Error state */}

                    {!loading && error && (

                        <div
                            className="ea-empty-state"
                            role="alert"
                        >

                            <AlertCircle size={35} />

                            <h3>
                                Unable to load applications
                            </h3>

                            <p>{error}</p>

                            <button
                                type="button"
                                className="ea-retry-button"
                                onClick={refreshApplications}
                            >
                                Try Again
                            </button>

                        </div>
                    )}


                    {/* Empty state */}

                    {!loading &&
                        !error &&
                        applications.length === 0 && (

                            <div className="ea-empty-state">

                                <ClipboardList size={42} />

                                <h3>
                                    No {status} applications
                                </h3>

                                <p>
                                    {search.trim()
                                        ? "No applications match your search."
                                        : `There are currently no ${status} applications.`
                                    }
                                </p>

                            </div>
                        )}


                    {/* Application cards */}

                    {!loading && !error && (

                        <div className="ea-application-list">

                            {applications.map(application => (

                                <article
                                    className="ea-application-card"
                                    key={
                                        application.application_id
                                    }
                                >

                                    {/* Applicant information */}

                                    <div className="ea-applicant-header">

                                        <div className="ea-avatar">
                                            <UserRound size={23} />
                                        </div>

                                        <div className="ea-applicant-name">

                                            <h3>
                                                {application.full_name}
                                            </h3>

                                            <p>
                                                {application.email}
                                            </p>

                                        </div>

                                        <span
                                            className={
                                                `ea-status-badge ea-status-${application.application_status}`
                                            }
                                        >
                                            {formatLabel(
                                                application.application_status
                                            )}
                                        </span>

                                    </div>


                                    {/* Personal particulars */}

                                    <div className="ea-particulars">

                                        <p>
                                            <strong>Country:</strong>
                                            {" "}
                                            {application.country ||
                                                "Not available"}
                                        </p>

                                        <p>
                                            <strong>
                                                Resident Status:
                                            </strong>
                                            {" "}
                                            {formatLabel(
                                                application.resident_status
                                            )}
                                        </p>

                                        <p>
                                            <strong>Applied:</strong>
                                            {" "}
                                            {formatDate(
                                                application.created_at
                                            )}
                                        </p>

                                    </div>


                                    {/* Portfolio */}

                                    <div className="ea-portfolio">

                                        <h4>
                                            About Me / Portfolio
                                        </h4>

                                        <p>
                                            {application.portfolio ||
                                                "No portfolio provided."}
                                        </p>

                                    </div>


                                    {/* Approve and reject buttons */}

                                    {application.application_status
                                        === "pending" && (

                                            <div className="ea-review-actions">

                                                <button
                                                    type="button"
                                                    className="ea-approve-button"
                                                    onClick={() =>
                                                        openReviewModal(
                                                            application,
                                                            "approve"
                                                        )
                                                    }
                                                >
                                                    <Check size={18} />
                                                    Approve
                                                </button>

                                                <button
                                                    type="button"
                                                    className="ea-reject-button"
                                                    onClick={() =>
                                                        openReviewModal(
                                                            application,
                                                            "reject"
                                                        )
                                                    }
                                                >
                                                    <X size={18} />
                                                    Reject
                                                </button>

                                            </div>
                                        )}


                                    {/* Previous review information */}

                                    {application.application_status
                                        !== "pending" && (

                                            <div className="ea-review-details">

                                                <h4>
                                                    Review Details
                                                </h4>

                                                <p>
                                                    <strong>
                                                        Reviewed by:
                                                    </strong>
                                                    {" "}
                                                    {application.reviewer_name ||
                                                        "Not available"}
                                                </p>

                                                <p>
                                                    <strong>
                                                        Reviewed at:
                                                    </strong>
                                                    {" "}
                                                    {formatDate(
                                                        application.reviewed_at
                                                    )}
                                                </p>

                                                <p>
                                                    <strong>Reason:</strong>
                                                    {" "}
                                                    {application.review_notes ||
                                                        "No reason provided."}
                                                </p>

                                            </div>
                                        )}


                                    {/* Rejected account deletion status */}
                                    {application.application_status === "rejected" && (
                                        <div className="ea-account-deletion">
                                            {application.account_deleted_at ? (
                                                <div className="ea-deletion-success">
                                                    <div className="ea-deletion-heading">
                                                        <CheckCircle size={19} />
                                                        <strong>Account Deleted</strong>
                                                    </div>
                                                    <p>
                                                        The original account has been deleted.
                                                        The applicant can register again using the same
                                                        email address, provided it has not already been registered again.
                                                    </p>
                                                </div>
                                            ) : application.cleanup_pending ? (
                                                <div className="ea-deletion-pending">
                                                    <div className="ea-deletion-heading">
                                                        <AlertCircle size={19} />
                                                        <strong>Account Deletion Pending</strong>
                                                    </div>
                                                    <p>
                                                        Account deletion has not been confirmed.
                                                        Retry deletion to release the email address.
                                                    </p>
                                                    <button
                                                        type="button"
                                                        className="ea-retry-deletion-button"
                                                        onClick={() => handleRetryDeletion(application)}
                                                        disabled={retryingDeletion !== null}
                                                    >
                                                        <RefreshCw
                                                            size={16}
                                                            className={retryingDeletion === application.application_id
                                                                ? "ea-deletion-spinner" : ""}
                                                        />
                                                        {retryingDeletion === application.application_id
                                                            ? "Deleting Account..."
                                                            : "Retry Account Deletion"}
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="ea-deletion-pending">
                                                    <div className="ea-deletion-heading">
                                                        <AlertCircle size={19} />
                                                        <strong>Account Migration Pending</strong>
                                                    </div>
                                                    <p>
                                                        This application was rejected before the re-registration
                                                        feature was introduced. Account migration is required.
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Supporting document */}

                                    <button
                                        type="button"
                                        className="ea-document-button"
                                        disabled={
                                            !application.has_credential ||
                                            openingDocument !== null
                                        }
                                        onClick={() =>
                                            handleViewDocument(
                                                application
                                            )
                                        }
                                    >

                                        <FileText size={24} />

                                        <span className="ea-document-text">

                                            <strong>
                                                Supporting Document
                                            </strong>

                                            <small>

                                                {openingDocument ===
                                                    application.application_id

                                                    ? "Opening document..."

                                                    : application.has_credential

                                                        ? "1 File · View document"

                                                        : "No document available"
                                                }

                                            </small>

                                        </span>

                                        {openingDocument ===
                                            application.application_id

                                            ? (
                                                <RefreshCw
                                                    size={18}
                                                    className="ea-spinning"
                                                />
                                            )

                                            : (
                                                <ExternalLink size={18} />
                                            )
                                        }

                                    </button>

                                </article>
                            ))}

                        </div>
                    )}


                    {/* Pagination */}

                    {!loading &&
                        !error &&
                        pagination.totalApplications > 0 && (

                            <div className="ea-pagination">

                                <p>

                                    Showing{" "}

                                    {(page - 1) * PAGE_SIZE + 1}

                                    {"–"}

                                    {Math.min(
                                        page * PAGE_SIZE,
                                        pagination.totalApplications
                                    )}

                                    {" of "}

                                    {pagination.totalApplications}

                                    {" applications"}

                                </p>

                                <div className="ea-pagination-controls">

                                    <button
                                        type="button"
                                        disabled={page <= 1}
                                        onClick={() =>
                                            setPage(previous =>
                                                Math.max(
                                                    1,
                                                    previous - 1
                                                )
                                            )
                                        }
                                        aria-label="Previous page"
                                    >
                                        <ChevronLeft size={22} />
                                    </button>

                                    <span>

                                        Page {page} of{" "}

                                        {Math.max(
                                            1,
                                            pagination.totalPages
                                        )}

                                    </span>

                                    <button
                                        type="button"
                                        disabled={
                                            page >=
                                            pagination.totalPages
                                        }
                                        onClick={() =>
                                            setPage(previous =>
                                                previous + 1
                                            )
                                        }
                                        aria-label="Next page"
                                    >
                                        <ChevronRight size={22} />
                                    </button>

                                </div>

                            </div>
                        )}

                </section>

            </main>


            {/* Approval / Rejection confirmation popup */}

            <dialog
                ref={reviewDialogRef}
                className="ea-modal"
                aria-labelledby="ea-modal-title"
                onCancel={event => {

                    event.preventDefault();

                    closeReviewModal();
                }}
            >

                {reviewModal && (

                    <form onSubmit={handleConfirmReview}>

                        <div
                            className={
                                `ea-modal-icon ${isRejecting
                                    ? "ea-modal-icon-reject"
                                    : "ea-modal-icon-approve"
                                }`
                            }
                        >

                            {isRejecting

                                ? <X size={30} />

                                : <Check size={30} />
                            }

                        </div>

                        <h2 id="ea-modal-title">

                            {isRejecting

                                ? "Reject Application?"

                                : "Approve Application?"
                            }

                        </h2>

                        <p className="ea-modal-description">

                            Are you sure you want to{" "}

                            {reviewModal.decision}

                            {" "}

                            <strong>
                                {reviewModal.application.full_name}
                            </strong>

                            's Plant Enthusiast application?

                        </p>

                        <p className="ea-modal-explanation">

                            {isRejecting

                                ? "The applicant will not be able to log in using their original account. Their application history and supporting document will be retained. Once the original account is successfully deleted, they can register again using the same email address as a normal user or Plant Enthusiast."

                                : "The applicant will be able to log in and access Plant Enthusiast features."
                            }

                        </p>


                        {/* Review reason */}

                        <div className="ea-reason-field">

                            <label htmlFor="ea-review-reason">

                                {isRejecting

                                    ? "Rejection Reason (Required)"

                                    : "Approval Reason (Optional)"
                                }

                            </label>

                            <textarea
                                id="ea-review-reason"
                                value={reason}
                                onChange={event => {

                                    setReason(event.target.value);

                                    setReviewError("");
                                }}
                                placeholder={
                                    isRejecting

                                        ? "Enter the reason for rejection..."

                                        : "Enter an optional reason..."
                                }
                                rows={4}
                                maxLength={1000}
                                required={isRejecting}
                                disabled={reviewing}
                            />

                            <small>
                                {reason.length}/1000 characters
                            </small>

                        </div>


                        {/* Review error */}

                        {reviewError && (

                            <div
                                className="ea-error-message"
                                role="alert"
                            >
                                <AlertCircle size={18} />

                                <span>
                                    {reviewError}
                                </span>
                            </div>
                        )}


                        {/* Confirmation buttons */}

                        <div className="ea-modal-actions">

                            <button
                                type="button"
                                className="ea-cancel-button"
                                onClick={closeReviewModal}
                                disabled={reviewing}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className={
                                    isRejecting

                                        ? "ea-reject-button"

                                        : "ea-approve-button"
                                }
                                disabled={
                                    reviewing ||
                                    (
                                        isRejecting &&
                                        !reason.trim()
                                    )
                                }
                            >

                                {reviewing

                                    ? "Processing..."

                                    : isRejecting

                                        ? "Confirm Rejection"

                                        : "Confirm Approval"
                                }

                            </button>

                        </div>

                    </form>
                )}

            </dialog>

        </div>
    );
}
