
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
    Ban,
    Trash2,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    ChevronUp,
    FileText,
    AlertCircle,
    UserRound
} from "lucide-react";

import {
    getActivityLogs,
    getActivityLogAdmins
} from "../../services/adminService";

import "../../styles/admin/ActivityLogs.css";



// Constants


const PAGE_SIZE = 10;

const ACTIVITY_TYPES = [

    {
        value: "all",
        label: "All Activities"
    },

    {
        value: "account_created",
        label: "Created"
    },

    {
        value: "application_approved",
        label: "Approved"
    },

    {
        value: "application_rejected",
        label: "Rejected"
    },

    {
        value: "account_suspended",
        label: "Suspended"
    },

    {
        value: "account_unsuspended",
        label: "Unsuspended"
    },

    {
        value: "account_deleted",
        label: "Deleted"
    }

];



// Activity display configuration


const ACTIVITY_CONFIG = {

    account_created: {
        label: "Account Created",
        icon: UserPlus,
        className: "created"
    },

    application_approved: {
        label: "Application Approved",
        icon: CheckCircle,
        className: "approved"
    },

    application_rejected: {
        label: "Application Rejected",
        icon: XCircle,
        className: "rejected"
    },

    account_suspended: {
        label: "Account Suspended",
        icon: Ban,
        className: "suspended"
    },

    account_unsuspended: {
        label: "Account Unsuspended",
        icon: CheckCircle,
        className: "unsuspended"
    },

    account_deleted: {
        label: "Account Deleted",
        icon: Trash2,
        className: "deleted"
    }

};



// Format date and time in Singapore time


function formatDateTime(value) {

    if (!value) {
        return "Unavailable";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Unavailable";
    }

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



// Activity Log Card


function ActivityLogCard({ log }) {

    const [showReason, setShowReason] =
        useState(false);


    const config =
        ACTIVITY_CONFIG[log.activity_type] || {

            label: "Unknown Activity",

            icon: History,

            className: "unknown"

        };


    const ActivityIcon = config.icon;


    const isSelfRegistration =
        log.activity_type === "account_created";


    const hasReason =
        typeof log.reason === "string" &&
        log.reason.trim().length > 0;


    return (

        <article className="al-log-card">

            {/* Activity header */}

            <div className="al-log-header">

                <div
                    className={
                        `al-activity-icon ${config.className}`
                    }
                >

                    <ActivityIcon size={21} />

                </div>

                <div className="al-log-heading">

                    <h3 className="al-log-title">

                        {config.label}

                    </h3>

                    <p className="al-log-date">

                        {formatDateTime(log.created_at)}

                    </p>

                </div>

            </div>


            <div className="al-log-divider" />


            {/* Affected user */}

            <div className="al-log-section">

                <span className="al-field-label">

                    Account affected

                </span>

                <div className="al-user-details">

                    <div className="al-user-avatar">

                        <UserRound size={19} />

                    </div>

                    <div className="al-user-information">

                        <p className="al-user-name">

                            {log.affected_user_name ||
                                "Unknown User"}

                        </p>

                        <p className="al-user-email">

                            {log.affected_user_email ||
                                "Email unavailable"}

                        </p>

                    </div>

                </div>

            </div>


            {/* Person performing the activity */}

            <div className="al-log-section">

                <span className="al-field-label">

                    Performed by

                </span>

                <p className="al-performer-name">

                    {log.performed_by_name ||
                        "Unknown User"}

                </p>

                {log.performed_by_email && (

                    <p className="al-performer-email">

                        {log.performed_by_email}

                    </p>

                )}

                {isSelfRegistration && (

                    <span className="al-self-registration">

                        Self-registration

                    </span>

                )}

            </div>


            {/* Expandable activity reason */}

            {hasReason && (

                <div className="al-reason-container">

                    <button
                        type="button"
                        className="al-reason-toggle"
                        aria-expanded={showReason}
                        aria-controls={
                            `al-reason-${log.log_id}`
                        }
                        onClick={() =>
                            setShowReason(previous => !previous)
                        }
                    >

                        <span className="al-reason-label">

                            <FileText size={16} />

                            {showReason
                                ? "Hide Reason"
                                : "View Reason"}

                        </span>

                        {showReason
                            ? <ChevronUp size={17} />
                            : <ChevronDown size={17} />}

                    </button>

                    {showReason && (

                        <div
                            id={`al-reason-${log.log_id}`}
                            className="al-reason-content"
                        >

                            {log.reason}

                        </div>

                    )}

                </div>

            )}

        </article>

    );

}



// Main Activity Logs Page


export default function ActivityLogs() {

    const navigate = useNavigate();


    
    // Activity records
    

    const [logs, setLogs] = useState([]);

    const [logsLoading, setLogsLoading] =
        useState(true);

    const [logsError, setLogsError] =
        useState("");


    
    // Administrator filter options
    

    const [admins, setAdmins] = useState([]);

    const [adminsLoading, setAdminsLoading] =
        useState(true);

    const [adminsError, setAdminsError] =
        useState("");


    
    // Search and filters
    

    const [search, setSearch] = useState("");

    const [activity, setActivity] =
        useState("all");

    const [performedBy, setPerformedBy] =
        useState("all");

    const [startDate, setStartDate] =
        useState("");

    const [endDate, setEndDate] =
        useState("");

    const [showFilters, setShowFilters] =
        useState(false);


    
    // Pagination
    

    const [page, setPage] = useState(1);

    const [totalPages, setTotalPages] =
        useState(1);

    const [totalLogs, setTotalLogs] =
        useState(0);


    
    // Refresh control
    

    const [refreshKey, setRefreshKey] =
        useState(0);


    
    // Filter validation
    

    const invalidDateRange = Boolean(

        startDate &&
        endDate &&
        startDate > endDate

    );


    const hasActiveFilters = Boolean(

        search.trim() ||
        activity !== "all" ||
        performedBy !== "all" ||
        startDate ||
        endDate

    );


    const advancedFilterCount =

        Number(performedBy !== "all") +
        Number(Boolean(startDate)) +
        Number(Boolean(endDate));


    
    // Retrieve activity logs
    

    useEffect(() => {

        if (invalidDateRange) {

            setLogs([]);

            setTotalLogs(0);

            setTotalPages(1);

            setLogsLoading(false);

            setLogsError("");

            return;

        }


        const controller =
            new AbortController();

        let active = true;


        setLogsLoading(true);

        setLogsError("");


        // Delay requests while typing

        const timeoutId = setTimeout(
            async () => {

                try {

                    const result =
                        await getActivityLogs({

                            search: search.trim(),

                            activity,

                            performedBy,

                            startDate,

                            endDate,

                            page,

                            limit: PAGE_SIZE,

                            signal: controller.signal

                        });


                    if (
                        !active ||
                        controller.signal.aborted
                    ) {
                        return;
                    }


                    const nextTotalPages =
                        Math.max(

                            1,

                            result.pagination?.totalPages || 1

                        );


                    setTotalPages(nextTotalPages);

                    setTotalLogs(
                        result.pagination?.totalLogs || 0
                    );


                    // Return to a valid page if needed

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

                        error.message ||
                        "Unable to retrieve activity logs."

                    );

                } finally {

                    if (
                        active &&
                        !controller.signal.aborted
                    ) {

                        setLogsLoading(false);

                    }

                }

            },

            350

        );


        return () => {

            active = false;

            clearTimeout(timeoutId);

            controller.abort();

        };


    }, [

        search,

        activity,

        performedBy,

        startDate,

        endDate,

        page,

        refreshKey,

        invalidDateRange

    ]);



    
    // Retrieve administrator filter options
    

    useEffect(() => {

        const controller =
            new AbortController();

        let active = true;


        async function loadAdmins() {

            setAdminsLoading(true);

            setAdminsError("");


            try {

                const result =
                    await getActivityLogAdmins({

                        signal: controller.signal

                    });


                if (
                    !active ||
                    controller.signal.aborted
                ) {
                    return;
                }


                setAdmins(result.admins || []);


            } catch (error) {

                if (
                    !active ||
                    controller.signal.aborted ||
                    error.name === "AbortError"
                ) {
                    return;
                }


                setAdminsError(

                    error.message ||
                    "Unable to retrieve administrators."

                );

            } finally {

                if (
                    active &&
                    !controller.signal.aborted
                ) {

                    setAdminsLoading(false);

                }

            }

        }


        loadAdmins();


        return () => {

            active = false;

            controller.abort();

        };


    }, [refreshKey]);



    
    // Search handler
    

    function handleSearchChange(event) {

        setSearch(event.target.value);

        setPage(1);

    }



    
    // Activity tab handler
    

    function handleActivityChange(value) {

        setActivity(value);

        setPage(1);

    }



    
    // Administrator filter handler
    

    function handlePerformedByChange(event) {

        setPerformedBy(event.target.value);

        setPage(1);

    }



    
    // Date filter handlers
    

    function handleStartDateChange(event) {

        setStartDate(event.target.value);

        setPage(1);

    }


    function handleEndDateChange(event) {

        setEndDate(event.target.value);

        setPage(1);

    }



    
    // Clear all filters
    

    function clearFilters() {

        setSearch("");

        setActivity("all");

        setPerformedBy("all");

        setStartDate("");

        setEndDate("");

        setPage(1);

    }



    
    // Refresh activity logs
    

    function refreshData() {

        setRefreshKey(previous => previous + 1);

    }



    
    // Pagination handlers
    

    function goToPreviousPage() {

        if (page > 1 && !logsLoading) {

            setPage(previous => previous - 1);

        }

    }


    function goToNextPage() {

        if (
            page < totalPages &&
            !logsLoading
        ) {

            setPage(previous => previous + 1);

        }

    }



    
    // Render Activity Logs Page
    

    return (

        <main className="al-page">

            <div className="al-content">


                {/* =========================
                    Page header
                    ========================= */}

                <header className="al-page-header">

                    <button
                        type="button"
                        className="al-back-button"
                        aria-label="Back to Admin Dashboard"
                        onClick={() => navigate("/admin")}
                    >

                        <ArrowLeft size={23} />

                    </button>


                    <div className="al-page-heading">

                        <h1>Activity Logs</h1>

                        <p>

                            Monitor user and administrative
                            activities

                        </p>

                    </div>


                    <button
                        type="button"
                        className="al-refresh-button"
                        aria-label="Refresh activity logs"
                        onClick={refreshData}
                        disabled={
                            logsLoading || adminsLoading
                        }
                    >

                        <RefreshCw

                            size={21}

                            className={
                                logsLoading || adminsLoading
                                    ? "al-spinning"
                                    : ""
                            }

                        />

                    </button>

                </header>



                {/* =========================
                    Activity Logs panel
                    ========================= */}

                <section className="al-panel">


                    {/* Panel heading */}

                    <div className="al-panel-header">

                        <div>

                            <h2>Activity History</h2>

                            <p>

                                View recorded account activities

                            </p>

                        </div>

                        <History size={27} />

                    </div>



                    {/* =====================
                        Search and filter
                        ===================== */}

                    <div className="al-search-row">

                        <div className="al-search-box">

                            <Search size={19} />

                            <input

                                type="search"

                                placeholder="Search name or email..."

                                aria-label="Search activity logs"

                                value={search}

                                maxLength={200}

                                onChange={handleSearchChange}

                            />

                        </div>


                        <button
                            type="button"
                            className={
                                `al-filter-button ${
                                    showFilters ||
                                    advancedFilterCount > 0
                                        ? "al-filter-active"
                                        : ""
                                }`
                            }
                            aria-expanded={showFilters}
                            aria-controls="al-filter-panel"
                            onClick={() =>
                                setShowFilters(
                                    previous => !previous
                                )
                            }
                        >

                            <SlidersHorizontal size={18} />

                            <span>Filter</span>

                            {advancedFilterCount > 0 && (

                                <span
                                    className="al-filter-count"
                                >

                                    {advancedFilterCount}

                                </span>

                            )}

                        </button>

                    </div>



                    {/* =====================
                        Advanced filters
                        ===================== */}

                    {showFilters && (

                        <div
                            id="al-filter-panel"
                            className="al-filter-panel"
                        >


                            {/* Administrator filter */}

                            <div className="al-filter-field">

                                <label htmlFor="al-performed-by">

                                    Performed by

                                </label>

                                <select

                                    id="al-performed-by"

                                    value={performedBy}

                                    onChange={
                                        handlePerformedByChange
                                    }

                                >

                                    <option value="all">

                                        Everyone

                                    </option>

                                    <option value="self">

                                        Self-registration

                                    </option>

                                    {admins.map(admin => (

                                        <option

                                            key={admin.id}

                                            value={admin.id}

                                        >

                                            {admin.full_name}

                                            {admin.email
                                                ? ` (${admin.email})`
                                                : ""}

                                        </option>

                                    ))}

                                </select>


                                {adminsLoading && (

                                    <p
                                        className="al-filter-hint"
                                    >

                                        Loading administrators...

                                    </p>

                                )}


                                {adminsError && (

                                    <div
                                        className="al-filter-error"
                                        role="alert"
                                    >

                                        <span>

                                            {adminsError}

                                        </span>

                                        <button
                                            type="button"
                                            onClick={refreshData}
                                        >

                                            Retry

                                        </button>

                                    </div>

                                )}

                            </div>



                            {/* Date range filters */}

                            <div className="al-date-grid">

                                <div
                                    className="al-filter-field"
                                >

                                    <label
                                        htmlFor="al-start-date"
                                    >

                                        From date

                                    </label>

                                    <input

                                        id="al-start-date"

                                        type="date"

                                        value={startDate}

                                        max={
                                            endDate || undefined
                                        }

                                        onChange={
                                            handleStartDateChange
                                        }

                                    />

                                </div>


                                <div
                                    className="al-filter-field"
                                >

                                    <label
                                        htmlFor="al-end-date"
                                    >

                                        To date

                                    </label>

                                    <input

                                        id="al-end-date"

                                        type="date"

                                        value={endDate}

                                        min={
                                            startDate || undefined
                                        }

                                        onChange={
                                            handleEndDateChange
                                        }

                                    />

                                </div>

                            </div>


                            <p className="al-filter-hint">

                                Dates are based on Singapore
                                time (GMT+8).

                            </p>


                            {invalidDateRange && (

                                <p
                                    className="al-date-error"
                                    role="alert"
                                >

                                    Start date cannot be after
                                    end date.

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



                    {/* =====================
                        Activity category tabs
                        ===================== */}

                    <div

                        className="al-activity-tabs"

                        role="group"

                        aria-label="Filter by activity type"

                    >

                        {ACTIVITY_TYPES.map(type => (

                            <button

                                key={type.value}

                                type="button"

                                className={
                                    `al-activity-tab ${
                                        activity === type.value
                                            ? "al-tab-active"
                                            : ""
                                    }`
                                }

                                aria-pressed={
                                    activity === type.value
                                }

                                onClick={() =>
                                    handleActivityChange(
                                        type.value
                                    )
                                }

                            >

                                {type.label}

                            </button>

                        ))}

                    </div>



                    {/* =====================
                        Results count
                        ===================== */}

                    <div className="al-results-header">

                        <p

                            className="al-results-count"

                            aria-live="polite"

                        >

                            {logsLoading

                                ? "Loading activities..."

                                : `${totalLogs} ${
                                    totalLogs === 1
                                        ? "activity record"
                                        : "activity records"
                                }`

                            }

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



                    {/* =====================
                        Invalid date state
                        ===================== */}

                    {invalidDateRange && (

                        <div className="al-state al-error-state">

                            <AlertCircle size={35} />

                            <h3>Invalid date range</h3>

                            <p>

                                Please select a valid start
                                and end date.

                            </p>

                            <button

                                type="button"

                                className="al-state-button"

                                onClick={() => setShowFilters(true)}

                            >

                                Edit Filters

                            </button>

                        </div>

                    )}



                    {/* =====================
                        Loading state
                        ===================== */}

                    {!invalidDateRange && logsLoading && (

                        <div

                            className="al-state al-loading-state"

                            role="status"

                        >

                            <RefreshCw

                                size={32}

                                className="al-spinning"

                            />

                            <h3>Loading activity logs</h3>

                            <p>Please wait a moment.</p>

                        </div>

                    )}



                    {/* =====================
                        Error state
                        ===================== */}

                    {!invalidDateRange &&
                        !logsLoading &&
                        logsError && (

                        <div

                            className="al-state al-error-state"

                            role="alert"

                        >

                            <AlertCircle size={35} />

                            <h3>Unable to load activity logs</h3>

                            <p>{logsError}</p>

                            <button

                                type="button"

                                className="al-state-button"

                                onClick={refreshData}

                            >

                                <RefreshCw size={16} />

                                Try Again

                            </button>

                        </div>

                    )}



                    {/* =====================
                        Empty state
                        ===================== */}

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

                                    : "Recorded account activities will appear here."

                                }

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



                    {/* =====================
                        Activity log records
                        ===================== */}

                    {!invalidDateRange &&
                        !logsLoading &&
                        !logsError &&
                        logs.length > 0 && (

                        <div className="al-log-list">

                            {logs.map(log => (

                                <ActivityLogCard

                                    key={log.log_id}

                                    log={log}

                                />

                            ))}

                        </div>

                    )}



                    {/* =====================
                        Pagination
                        ===================== */}

                    {!invalidDateRange &&
                        !logsLoading &&
                        !logsError &&
                        totalLogs > 0 && (

                        <div className="al-pagination">

                            <button

                                type="button"

                                className="al-pagination-button"

                                aria-label="Previous page"

                                onClick={goToPreviousPage}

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

                                onClick={goToNextPage}

                                disabled={page >= totalPages}

                            >

                                <ChevronRight size={22} />

                            </button>

                        </div>

                    )}

                </section>



                {/* =========================
                    Page footer
                    ========================= */}

                <footer className="al-page-footer">

                    All activity timestamps are displayed
                    in Singapore time.

                </footer>

            </div>

        </main>

    );

}
