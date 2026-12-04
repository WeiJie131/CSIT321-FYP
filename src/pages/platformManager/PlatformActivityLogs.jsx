import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    ArrowLeft,
    Search,
    SlidersHorizontal,
    RefreshCw,
    History,
    UserPlus,
    CheckCircle,
    XCircle,
    FilePenLine,
    MessageSquareText,
    Camera,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    ChevronUp,
    FileText,
    AlertCircle,
    UserRound
} from "lucide-react";

import { getPlatformManagerActivityLogs } from "../../services/platformManagerService";

import "../../styles/admin/ActivityLogs.css";

const PAGE_SIZE = 10;

const ACTIVITY_TYPES = [
    { value: "all", label: "All Activities" },
    { value: "contribution_submitted", label: "Contributions" },
    { value: "contribution_approved", label: "Approved" },
    { value: "contribution_rejected", label: "Rejected" },
    { value: "feedback_submitted", label: "Feedback" },
    { value: "plant_recognised", label: "Recognitions" },
    { value: "account_created", label: "Accounts" }
];

const ACTIVITY_CONFIG = {
    account_created: {
        label: "Account Created",
        icon: UserPlus,
        className: "created"
    },
    application_approved: {
        label: "Enthusiast Approved",
        icon: CheckCircle,
        className: "approved"
    },
    contribution_submitted: {
        label: "Storycard Submission",
        icon: FilePenLine,
        className: "created"
    },
    contribution_approved: {
        label: "Storycard Approved",
        icon: CheckCircle,
        className: "approved"
    },
    contribution_rejected: {
        label: "Storycard Rejected",
        icon: XCircle,
        className: "rejected"
    },
    feedback_submitted: {
        label: "Feedback Submitted",
        icon: MessageSquareText,
        className: "unsuspended"
    },
    plant_recognised: {
        label: "Plant Recognised",
        icon: Camera,
        className: "approved"
    }
};

function formatDateTime(value) {
    if (!value) return "Unavailable";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Unavailable";

    return new Intl.DateTimeFormat("en-SG", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Singapore"
    }).format(date);
}

function PlatformActivityLogCard({ log }) {
    const [showDetails, setShowDetails] = useState(false);

    const config = ACTIVITY_CONFIG[log.activity_type] || {
        label: "Activity",
        icon: History,
        className: "unknown"
    };

    const ActivityIcon = config.icon;
    const hasDetails =
        typeof log.details === "string" && log.details.trim().length > 0;

    return (
        <article className="al-log-card">
            <div className="al-log-header">
                <div className={`al-activity-icon ${config.className}`}>
                    <ActivityIcon size={21} />
                </div>

                <div className="al-log-heading">
                    <h3 className="al-log-title">{config.label}</h3>
                    <p className="al-log-date">{formatDateTime(log.created_at)}</p>
                </div>
            </div>

            <div className="al-log-divider" />

            <div className="al-log-section">
                <span className="al-field-label">
                    {log.actor_role === "plant_enthusiast"
                        ? "Plant Enthusiast"
                        : "User"}
                </span>

                <div className="al-user-details">
                    <div className="al-user-avatar">
                        <UserRound size={19} />
                    </div>

                    <div className="al-user-information">
                        <p className="al-user-name">
                            {log.actor_name || "Unknown User"}
                        </p>
                        <p className="al-user-email">
                            {log.actor_email || "Email unavailable"}
                        </p>
                    </div>
                </div>
            </div>

            <div className="al-log-section">
                <span className="al-field-label">Activity Summary</span>
                <p className="al-performer-name">{log.summary}</p>
            </div>

            {hasDetails && (
                <div className="al-reason-container">
                    <button
                        type="button"
                        className="al-reason-toggle"
                        aria-expanded={showDetails}
                        onClick={() => setShowDetails((prev) => !prev)}
                    >
                        <span className="al-reason-label">
                            <FileText size={16} />
                            {showDetails ? "Hide Details" : "View Details"}
                        </span>
                        {showDetails ? (
                            <ChevronUp size={17} />
                        ) : (
                            <ChevronDown size={17} />
                        )}
                    </button>

                    {showDetails && (
                        <div className="al-reason-content">{log.details}</div>
                    )}
                </div>
            )}
        </article>
    );
}

export default function PlatformActivityLogs() {
    const navigate = useNavigate();

    const [logs, setLogs] = useState([]);
    const [logsLoading, setLogsLoading] = useState(true);
    const [logsError, setLogsError] = useState("");

    const [search, setSearch] = useState("");
    const [role, setRole] = useState("all");
    const [activity, setActivity] = useState("all");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [showFilters, setShowFilters] = useState(false);

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalLogs, setTotalLogs] = useState(0);
    const [refreshKey, setRefreshKey] = useState(0);

    const invalidDateRange = Boolean(
        startDate && endDate && startDate > endDate
    );

    const hasActiveFilters = Boolean(
        search.trim() ||
            role !== "all" ||
            activity !== "all" ||
            startDate ||
            endDate
    );

    const advancedFilterCount =
        Number(role !== "all") +
        Number(Boolean(startDate)) +
        Number(Boolean(endDate));

    useEffect(() => {
        if (invalidDateRange) {
            return;
        }

        const controller = new AbortController();
        let active = true;

        const timeoutId = setTimeout(async () => {
            if (!active) return;
            setLogsLoading(true);
            setLogsError("");

            try {
                const result = await getPlatformManagerActivityLogs({
                    search: search.trim(),
                    role,
                    activity,
                    startDate,
                    endDate,
                    page,
                    limit: PAGE_SIZE,
                    signal: controller.signal
                });

                if (!active || controller.signal.aborted) return;

                const nextTotalPages = Math.max(
                    1,
                    result.pagination?.totalPages || 1
                );
                setTotalPages(nextTotalPages);
                setTotalLogs(result.pagination?.totalLogs || 0);

                if (page > nextTotalPages) {
                    setPage(nextTotalPages);
                    return;
                }

                setLogs(result.logs || []);
            } catch (error) {
                if (
                    !active ||
                    controller.signal.aborted ||
                    error.name === "AbortError"
                ) {
                    return;
                }

                setLogs([]);
                setTotalLogs(0);
                setTotalPages(1);
                setLogsError(
                    error.message || "Unable to retrieve activity logs."
                );
            } finally {
                if (active && !controller.signal.aborted) {
                    setLogsLoading(false);
                }
            }
        }, 300);

        return () => {
            active = false;
            clearTimeout(timeoutId);
            controller.abort();
        };
    }, [
        search,
        role,
        activity,
        startDate,
        endDate,
        page,
        refreshKey,
        invalidDateRange
    ]);

    function clearFilters() {
        setSearch("");
        setRole("all");
        setActivity("all");
        setStartDate("");
        setEndDate("");
        setPage(1);
    }

    return (
        <main className="al-page">
            <div className="al-content">
                <header className="al-page-header">
                    <button
                        type="button"
                        className="al-back-button"
                        aria-label="Back to Platform Manager Dashboard"
                        onClick={() => navigate("/platform-manager")}
                    >
                        <ArrowLeft size={23} />
                    </button>

                    <div className="al-page-heading">
                        <h1>Activity Logs</h1>
                        <p>
                            Monitor activities of all users and plant enthusiasts
                        </p>
                    </div>

                    <button
                        type="button"
                        className="al-refresh-button"
                        aria-label="Refresh activity logs"
                        onClick={() => setRefreshKey((k) => k + 1)}
                        disabled={logsLoading}
                    >
                        <RefreshCw
                            size={21}
                            className={logsLoading ? "al-spinning" : ""}
                        />
                    </button>
                </header>

                <section className="al-panel">
                    <div className="al-panel-header">
                        <div>
                            <h2>Activity History</h2>
                            <p>
                                Track user & plant enthusiast submissions,
                                feedback, recognitions and accounts
                            </p>
                        </div>
                        <History size={27} />
                    </div>

                    <div className="al-search-row">
                        <div className="al-search-box">
                            <Search size={19} />
                            <input
                                type="search"
                                placeholder="Search name, email or activity..."
                                aria-label="Search activity logs"
                                value={search}
                                maxLength={200}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                            />
                        </div>

                        <button
                            type="button"
                            className={`al-filter-button ${
                                showFilters || advancedFilterCount > 0
                                    ? "al-filter-active"
                                    : ""
                            }`}
                            aria-expanded={showFilters}
                            aria-controls="pm-al-filter-panel"
                            onClick={() => setShowFilters((prev) => !prev)}
                        >
                            <SlidersHorizontal size={18} />
                            <span>Filter</span>
                            {advancedFilterCount > 0 && (
                                <span className="al-filter-count">
                                    {advancedFilterCount}
                                </span>
                            )}
                        </button>
                    </div>

                    {showFilters && (
                        <div id="pm-al-filter-panel" className="al-filter-panel">
                            <div className="al-filter-field">
                                <label htmlFor="pm-al-role">Account Type</label>
                                <select
                                    id="pm-al-role"
                                    value={role}
                                    onChange={(e) => {
                                        setRole(e.target.value);
                                        setPage(1);
                                    }}
                                >
                                    <option value="all">
                                        All Users & Plant Enthusiasts
                                    </option>
                                    <option value="user">Users Only</option>
                                    <option value="plant_enthusiast">
                                        Plant Enthusiasts Only
                                    </option>
                                </select>
                            </div>

                            <div className="al-date-grid">
                                <div className="al-filter-field">
                                    <label htmlFor="pm-al-start-date">
                                        From date
                                    </label>
                                    <input
                                        id="pm-al-start-date"
                                        type="date"
                                        value={startDate}
                                        max={endDate || undefined}
                                        onChange={(e) => {
                                            setStartDate(e.target.value);
                                            setPage(1);
                                        }}
                                    />
                                </div>

                                <div className="al-filter-field">
                                    <label htmlFor="pm-al-end-date">
                                        To date
                                    </label>
                                    <input
                                        id="pm-al-end-date"
                                        type="date"
                                        value={endDate}
                                        min={startDate || undefined}
                                        onChange={(e) => {
                                            setEndDate(e.target.value);
                                            setPage(1);
                                        }}
                                    />
                                </div>
                            </div>

                            <p className="al-filter-hint">
                                Dates are based on Singapore time (GMT+8).
                            </p>

                            {invalidDateRange && (
                                <p className="al-date-error" role="alert">
                                    Start date cannot be after end date.
                                </p>
                            )}

                            <button
                                type="button"
                                className="al-clear-filters-button"
                                onClick={clearFilters}
                                disabled={!hasActiveFilters}
                            >
                                Clear Filters
                            </button>
                        </div>
                    )}

                    <div
                        className="al-activity-tabs"
                        role="group"
                        aria-label="Filter by activity type"
                    >
                        {ACTIVITY_TYPES.map((type) => (
                            <button
                                key={type.value}
                                type="button"
                                className={`al-activity-tab ${
                                    activity === type.value
                                        ? "al-tab-active"
                                        : ""
                                }`}
                                aria-pressed={activity === type.value}
                                onClick={() => {
                                    setActivity(type.value);
                                    setPage(1);
                                }}
                            >
                                {type.label}
                            </button>
                        ))}
                    </div>

                    <div className="al-results-header">
                        <p className="al-results-count" aria-live="polite">
                            {logsLoading
                                ? "Loading activities..."
                                : `${totalLogs} ${
                                      totalLogs === 1
                                          ? "activity record"
                                          : "activity records"
                                  }`}
                        </p>

                        {hasActiveFilters && (
                            <button
                                type="button"
                                className="al-clear-link"
                                onClick={clearFilters}
                            >
                                Clear Filters
                            </button>
                        )}
                    </div>

                    {invalidDateRange && (
                        <div className="al-state al-error-state">
                            <AlertCircle size={35} />
                            <h3>Invalid date range</h3>
                            <p>Please select a valid start and end date.</p>
                        </div>
                    )}

                    {!invalidDateRange && logsLoading && (
                        <div
                            className="al-state al-loading-state"
                            role="status"
                        >
                            <RefreshCw size={32} className="al-spinning" />
                            <h3>Loading activity logs</h3>
                            <p>Please wait a moment.</p>
                        </div>
                    )}

                    {!invalidDateRange && !logsLoading && logsError && (
                        <div className="al-state al-error-state" role="alert">
                            <AlertCircle size={35} />
                            <h3>Unable to load activity logs</h3>
                            <p>{logsError}</p>
                            <button
                                type="button"
                                className="al-state-button"
                                onClick={() => setRefreshKey((k) => k + 1)}
                            >
                                <RefreshCw size={16} />
                                Try Again
                            </button>
                        </div>
                    )}

                    {!invalidDateRange &&
                        !logsLoading &&
                        !logsError &&
                        logs.length === 0 && (
                            <div className="al-state al-empty-state">
                                <History size={43} />
                                <h3>No activity records found</h3>
                                <p>
                                    {hasActiveFilters
                                        ? "Try changing your search or filters."
                                        : "User and plant enthusiast activities will appear here."}
                                </p>
                                {hasActiveFilters && (
                                    <button
                                        type="button"
                                        className="al-state-button"
                                        onClick={clearFilters}
                                    >
                                        Clear Filters
                                    </button>
                                )}
                            </div>
                        )}

                    {!invalidDateRange &&
                        !logsLoading &&
                        !logsError &&
                        logs.length > 0 && (
                            <div className="al-log-list">
                                {logs.map((log) => (
                                    <PlatformActivityLogCard
                                        key={log.log_id}
                                        log={log}
                                    />
                                ))}
                            </div>
                        )}

                    {!invalidDateRange &&
                        !logsLoading &&
                        !logsError &&
                        totalLogs > 0 && (
                            <div className="al-pagination">
                                <button
                                    type="button"
                                    className="al-pagination-button"
                                    aria-label="Previous page"
                                    onClick={() =>
                                        setPage((p) => Math.max(1, p - 1))
                                    }
                                    disabled={page <= 1}
                                >
                                    <ChevronLeft size={22} />
                                </button>

                                <span className="al-page-number">
                                    Page {page} of {totalPages}
                                </span>

                                <button
                                    type="button"
                                    className="al-pagination-button"
                                    aria-label="Next page"
                                    onClick={() =>
                                        setPage((p) =>
                                            Math.min(totalPages, p + 1)
                                        )
                                    }
                                    disabled={page >= totalPages}
                                >
                                    <ChevronRight size={22} />
                                </button>
                            </div>
                        )}
                </section>

                <footer className="al-page-footer">
                    All activity timestamps are displayed in Singapore time.
                </footer>
            </div>
        </main>
    );
}
