import "../../styles/admin/ManageUserAccounts.css";

import {
    useEffect,
    useRef,
    useState
} from "react";

import {
    useNavigate,
    useSearchParams
} from "react-router-dom";

import {
    ArrowLeft,
    Search,
    SlidersHorizontal,
    RefreshCw,
    UserRound,
    Users,
    MoreVertical,
    Ban,
    CheckCircle,
    Trash2,
    AlertCircle,
    AlertTriangle,
    ChevronLeft,
    ChevronRight,
    X
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

import {
    getAdminUsers,
    suspendUserAccount,
    unsuspendUserAccount,
    deleteUserAccount,
    getAccountDeletionJobs,
    retryUserAccountDeletion
} from "../../services/adminService";

import "../../styles/admin/ManageUserAccounts.css";



// Configuration


const PAGE_SIZE = 10;

const CATEGORIES = [
    { value: "all", label: "All Users" },
    { value: "local", label: "Locals" },
    { value: "tourist", label: "Tourists" },
    {
        value: "platform_manager",
        label: "Platform Managers"
    },
    {
        value: "plant_enthusiast",
        label: "Plant Enthusiasts"
    }
];

const STATUSES = [
    { value: "all", label: "All Statuses" },
    { value: "active", label: "Active" },
    { value: "suspended", label: "Suspended" },
    { value: "pending", label: "Pending" },
    { value: "rejected", label: "Rejected" }
];

const CATEGORY_LABELS = {
    local: "Local",
    tourist: "Tourist",
    plant_enthusiast: "Plant Enthusiast",
    platform_manager: "Platform Manager",
    user_admin: "User Admin",
    visitor: "Visitor"
};

const STATUS_LABELS = {
    active: "Active",
    suspended: "Suspended",
    pending: "Pending",
    rejected: "Rejected"
};



// Format date


function formatDate(value) {

    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return date.toLocaleDateString("en-SG", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Singapore"
    });

}



// Main component


export default function ManageUserAccounts() {

    const navigate = useNavigate();

    const { user: currentUser } = useAuth();

    const [searchParams] = useSearchParams();


    
    // User accounts
    

    const [users, setUsers] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [success, setSuccess] = useState("");


    
    // Search and filters
    

    const [search, setSearch] = useState(
        searchParams.get("search") || ""
    );

    const [category, setCategory] = useState(() => {

        const value = searchParams.get("category");

        return CATEGORIES.some(
            item => item.value === value
        ) ? value : "all";

    });

    const [status, setStatus] = useState(() => {

        const value = searchParams.get("status");

        return STATUSES.some(
            item => item.value === value
        ) ? value : "all";

    });

    const [showFilters, setShowFilters] =
        useState(false);


    
    // Pagination
    

    const [page, setPage] = useState(1);

    const [totalPages, setTotalPages] = useState(1);

    const [totalUsers, setTotalUsers] = useState(0);

    const [refreshKey, setRefreshKey] = useState(0);


    
    // Account action menu
    

    const [openMenuId, setOpenMenuId] =
        useState(null);


    
    // Confirmation dialog
    

    const dialogRef = useRef(null);

    const actionLockRef = useRef(false);

    const [selectedUser, setSelectedUser] =
        useState(null);

    const [selectedAction, setSelectedAction] =
        useState("");

    const [reason, setReason] = useState("");

    const [confirmed, setConfirmed] =
        useState(false);

    const [actionLoading, setActionLoading] =
        useState(false);

    const [actionError, setActionError] =
        useState("");


    
    // Incomplete account deletions
    

    const [deletionJobs, setDeletionJobs] =
        useState([]);

    const [jobsLoading, setJobsLoading] =
        useState(true);

    const [jobsError, setJobsError] =
        useState("");


    
    // Retrieve user accounts
    

    useEffect(() => {

        let active = true;

        const controller = new AbortController();

        setLoading(true);
        setError("");
        setOpenMenuId(null);

        const timeout = setTimeout(async () => {

            try {

                const result = await getAdminUsers({

                    search: search.trim(),

                    category,

                    status,

                    page,

                    limit: PAGE_SIZE,

                    signal: controller.signal

                });

                if (!active) return;

                const lastPage = Math.max(
                    1,
                    result.pagination?.totalPages || 1
                );

                setTotalPages(lastPage);

                setTotalUsers(
                    result.pagination?.totalUsers || 0
                );

                if (page > lastPage) {

                    setPage(lastPage);

                    return;

                }

                setUsers(result.users || []);

            } catch (err) {

                if (
                    !active ||
                    err.name === "AbortError"
                ) {
                    return;
                }

                setUsers([]);

                setError(
                    err.message ||
                    "Unable to retrieve user accounts."
                );

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        }, 350);

        return () => {

            active = false;

            clearTimeout(timeout);

            controller.abort();

        };

    }, [
        search,
        category,
        status,
        page,
        refreshKey
    ]);


    
    // Retrieve incomplete account deletions
    

    useEffect(() => {

        let active = true;

        const controller = new AbortController();

        async function loadDeletionJobs() {

            setJobsLoading(true);

            setJobsError("");

            try {

                const result =
                    await getAccountDeletionJobs({

                        signal: controller.signal

                    });

                if (active) {

                    setDeletionJobs(
                        result.deletionJobs || []
                    );

                }

            } catch (err) {

                if (
                    !active ||
                    err.name === "AbortError"
                ) {
                    return;
                }

                setJobsError(
                    err.message ||
                    "Unable to retrieve incomplete deletions."
                );

            } finally {

                if (active) {
                    setJobsLoading(false);
                }

            }

        }

        loadDeletionJobs();

        return () => {

            active = false;

            controller.abort();

        };

    }, [refreshKey]);


    
    // Close action menu when clicking outside
    

    useEffect(() => {

        function handleOutsideClick(event) {

            if (
                !event.target.closest?.(
                    ".mua-action-menu"
                )
            ) {

                setOpenMenuId(null);

            }

        }

        document.addEventListener(
            "click",
            handleOutsideClick
        );

        return () => {

            document.removeEventListener(
                "click",
                handleOutsideClick
            );

        };

    }, []);


    
    // Refresh page data
    

    function refreshData() {

        setOpenMenuId(null);

        setRefreshKey(previous => previous + 1);

    }


    
    // Search and filter handlers
    

    function handleSearchChange(event) {

        setSearch(event.target.value);

        setPage(1);

    }

    function handleCategoryChange(value) {

        setCategory(value);

        setPage(1);

        setOpenMenuId(null);

    }

    function handleStatusChange(event) {

        setStatus(event.target.value);

        setPage(1);

    }

    function clearFilters() {

        setSearch("");

        setCategory("all");

        setStatus("all");

        setPage(1);

        setShowFilters(false);

    }


    
    // Check for pending deletion
    

    function hasPendingDeletion(userId) {

        return deletionJobs.some(
            job => job.user_id === userId
        );

    }


    
    // Determine available account actions
    

    function getAvailableActions(account) {

        if (
            account.role === "user_admin" ||
            account.id === currentUser?.id
        ) {

            return [];

        }

        // Do not display destructive actions until
        // the deletion jobs have been checked.

        if (jobsLoading || jobsError) {

            return [];

        }

        if (hasPendingDeletion(account.id)) {

            return ["retry"];

        }

        switch (account.account_status) {

            case "active":

                return ["suspend", "delete"];

            case "suspended":

                return ["unsuspend", "delete"];

            case "pending":

                return ["delete"];

            default:

                return [];

        }

    }


    
    // Open confirmation dialog
    

    function openActionDialog(account, action) {

        if (actionLockRef.current) return;

        setSelectedUser(account);

        setSelectedAction(action);

        setReason("");

        setConfirmed(false);

        setActionError("");

        setSuccess("");

        setOpenMenuId(null);

        if (!dialogRef.current?.open) {

            dialogRef.current?.showModal();

        }

    }


    
    // Close confirmation dialog
    

    function closeActionDialog() {

        if (actionLockRef.current) return;

        dialogRef.current?.close();

        setSelectedUser(null);

        setSelectedAction("");

        setReason("");

        setConfirmed(false);

        setActionError("");

    }


    
    // Execute account action
    

    async function handleConfirmAction(event) {

        event.preventDefault();

        if (
            !selectedUser ||
            actionLockRef.current
        ) {
            return;
        }

        const trimmedReason = reason.trim();

        if (
            selectedAction === "suspend" &&
            !trimmedReason
        ) {

            setActionError(
                "Please provide a suspension reason."
            );

            return;

        }

        if (trimmedReason.length > 1000) {

            setActionError(
                "The reason must not exceed 1000 characters."
            );

            return;

        }

        if (
            ["delete", "retry"].includes(selectedAction) &&
            !confirmed
        ) {

            setActionError(
                "Please confirm permanent account deletion."
            );

            return;

        }

        actionLockRef.current = true;

        setActionLoading(true);

        setActionError("");

        let completed = false;

        try {

            let result;

            switch (selectedAction) {

                case "suspend":

                    result = await suspendUserAccount(
                        selectedUser.id,
                        trimmedReason
                    );

                    break;

                case "unsuspend":

                    result = await unsuspendUserAccount(
                        selectedUser.id,
                        trimmedReason
                    );

                    break;

                case "delete":

                    result = await deleteUserAccount(
                        selectedUser.id,
                        true
                    );

                    break;

                case "retry":

                    result = await retryUserAccountDeletion(
                        selectedUser.id
                    );

                    break;

                default:

                    throw new Error(
                        "Invalid account action."
                    );

            }

            setSuccess(
                result.message ||
                "Account updated successfully."
            );

            completed = true;

        } catch (err) {

            if (err.details?.cleanup_pending) {

                setActionError(
                    "Deletion is incomplete. Close this dialog " +
                    "and use Retry Deletion in the incomplete " +
                    "account deletions section."
                );

                setSelectedAction("retry");

                setConfirmed(false);

            } else {

                setActionError(
                    err.message ||
                    "Unable to complete account action."
                );

            }

        } finally {

            actionLockRef.current = false;

            setActionLoading(false);

            // Refresh even after an error because the
            // backend may have partially completed deletion.

            refreshData();

            if (completed) {

                closeActionDialog();

            }

        }

    }


    
    // Confirmation dialog configuration
    

    const actionTitles = {

        suspend: "Suspend Account",

        unsuspend: "Unsuspend Account",

        delete: "Delete Account",

        retry: "Retry Account Deletion"

    };

    const actionDescriptions = {

        suspend:
            "This user will no longer be able to log in " +
            "or access protected features. Their account " +
            "information and existing data will be retained.",

        unsuspend:
            "This user's account will be restored. They " +
            "will be able to log in again using their " +
            "existing email address and password.",

        delete:
            "This account and its associated live records " +
            "will be permanently deleted. Administrative " +
            "activity logs and previously archived rejected " +
            "applications will be retained.",

        retry:
            "This will resume the previously requested " +
            "permanent deletion and complete any remaining " +
            "account or supporting document cleanup."

    };

    const actionIcons = {

        suspend: Ban,

        unsuspend: CheckCircle,

        delete: Trash2,

        retry: RefreshCw

    };

    const ActionIcon =
        actionIcons[selectedAction] || AlertTriangle;

    const isDeletionAction =
        ["delete", "retry"].includes(selectedAction);

    const confirmDisabled =

        actionLoading ||

        (
            selectedAction === "suspend" &&
            !reason.trim()
        ) ||

        (
            isDeletionAction &&
            !confirmed
        );


    
    // Render page
    

    return (

        <div className="mua-page">

            <main className="mua-content">


                {/* Page header */}

                <header className="mua-header">

                    <button
                        type="button"
                        className="mua-back-button"
                        onClick={() => navigate("/admin")}
                        aria-label="Back to Admin Dashboard"
                    >
                        <ArrowLeft size={24} />
                    </button>

                    <div className="mua-header-text">

                        <h1>Manage User Accounts</h1>

                        <p>
                            View and manage registered users
                        </p>

                    </div>

                    <button
                        type="button"
                        className="mua-refresh-button"
                        onClick={refreshData}
                        disabled={loading || actionLoading}
                        aria-label="Refresh user accounts"
                    >
                        <RefreshCw size={21} />
                    </button>

                </header>


                {/* Success message */}

                {success && (

                    <div
                        className="mua-success-message"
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


                {/* Incomplete account deletions */}

                {(deletionJobs.length > 0 ||
                    jobsError) && (

                    <section className="mua-deletion-panel">

                        <div className="mua-deletion-heading">

                            <AlertTriangle size={22} />

                            <div>

                                <h2>
                                    Incomplete Account Deletions
                                </h2>

                                <p>
                                    Resume unfinished deletion
                                    operations.
                                </p>

                            </div>

                        </div>

                        {jobsError && (

                            <div
                                className="mua-error-message"
                                role="alert"
                            >

                                <p>{jobsError}</p>

                                <button
                                    type="button"
                                    onClick={refreshData}
                                >
                                    Try Again
                                </button>

                            </div>

                        )}

                        {deletionJobs.map(job => (

                            <article
                                className="mua-deletion-card"
                                key={job.deletion_id}
                            >

                                <div className="mua-deletion-info">

                                    <h3>{job.full_name}</h3>

                                    <p>{job.email}</p>

                                    <span>
                                        {job.auth_deleted_at
                                            ? "Account removed — cleanup pending"
                                            : "Account deletion pending"}
                                    </span>

                                </div>

                                <button
                                    type="button"
                                    className="mua-retry-button"
                                    disabled={actionLoading}
                                    onClick={() =>
                                        openActionDialog(
                                            {
                                                id: job.user_id,
                                                full_name: job.full_name,
                                                email: job.email,
                                                role: job.role
                                            },
                                            "retry"
                                        )
                                    }
                                >

                                    <RefreshCw size={16} />

                                    Retry Deletion

                                </button>

                            </article>

                        ))}

                    </section>

                )}


                {/* Main user accounts panel */}

                <section className="mua-panel">

                    <div className="mua-panel-heading">

                        <h2>User Accounts</h2>

                        <Users size={23} />

                    </div>


                    {/* Search and filter */}

                    <div className="mua-search-row">

                        <div className="mua-search-box">

                            <Search size={19} />

                            <input
                                type="search"
                                placeholder="Search name or email..."
                                value={search}
                                maxLength={200}
                                onChange={handleSearchChange}
                                aria-label="Search user accounts"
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
                                    <X size={17} />
                                </button>

                            )}

                        </div>

                        <button
                            type="button"
                            className={
                                `mua-filter-button ${
                                    showFilters ||
                                    status !== "all"
                                        ? "mua-filter-active"
                                        : ""
                                }`
                            }
                            onClick={() =>
                                setShowFilters(
                                    previous => !previous
                                )
                            }
                            aria-expanded={showFilters}
                        >

                            <SlidersHorizontal size={18} />

                            Filter

                        </button>

                    </div>


                    {/* Filter options */}

                    {showFilters && (

                        <div className="mua-filter-panel">

                            <label htmlFor="mua-status">

                                Account Status

                            </label>

                            <select
                                id="mua-status"
                                value={status}
                                onChange={handleStatusChange}
                            >

                                {STATUSES.map(item => (

                                    <option
                                        key={item.value}
                                        value={item.value}
                                    >
                                        {item.label}
                                    </option>

                                ))}

                            </select>

                            <button
                                type="button"
                                className="mua-clear-filters"
                                onClick={clearFilters}
                            >

                                Clear Filters

                            </button>

                        </div>

                    )}


                    {/* Category tabs */}

                    <div
                        className="mua-category-tabs"
                        aria-label="Account categories"
                    >

                        {CATEGORIES.map(item => (

                            <button
                                type="button"
                                key={item.value}
                                className={
                                    `mua-category-tab ${
                                        category === item.value
                                            ? "mua-tab-active"
                                            : ""
                                    }`
                                }
                                onClick={() =>
                                    handleCategoryChange(
                                        item.value
                                    )
                                }
                                aria-pressed={
                                    category === item.value
                                }
                            >

                                {item.label}

                            </button>

                        ))}

                    </div>


                    {/* Result count */}

                    {!loading && !error && (

                        <div className="mua-result-count">

                            {totalUsers} user account
                            {totalUsers !== 1 ? "s" : ""}

                        </div>

                    )}


                    {/* Loading state */}

                    {loading && (

                        <div
                            className="mua-loading-state"
                            role="status"
                        >

                            <RefreshCw
                                size={28}
                                className="mua-spinner"
                            />

                            <p>Loading user accounts...</p>

                        </div>

                    )}


                    {/* Error state */}

                    {!loading && error && (

                        <div
                            className="mua-error-state"
                            role="alert"
                        >

                            <AlertCircle size={30} />

                            <p>{error}</p>

                            <button
                                type="button"
                                onClick={refreshData}
                            >
                                Try Again
                            </button>

                        </div>

                    )}


                    {/* Empty state */}

                    {!loading &&
                        !error &&
                        users.length === 0 && (

                        <div className="mua-empty-state">

                            <Users size={38} />

                            <h3>No user accounts found</h3>

                            <p>
                                Try changing your search
                                or filter options.
                            </p>

                            <button
                                type="button"
                                onClick={clearFilters}
                            >
                                Clear Filters
                            </button>

                        </div>

                    )}


                    {/* User account cards */}

                    {!loading && !error && (

                        <div className="mua-user-list">

                            {users.map(account => {

                                const actions =
                                    getAvailableActions(
                                        account
                                    );

                                const deletionPending =
                                    hasPendingDeletion(
                                        account.id
                                    );

                                return (

                                    <article
                                        className="mua-user-card"
                                        key={account.id}
                                    >

                                        <div className="mua-user-top">

                                            <div className="mua-avatar">

                                                <UserRound size={24} />

                                            </div>

                                            <div className="mua-user-info">

                                                <h3>
                                                    {account.full_name}
                                                </h3>

                                                <p>
                                                    {account.email ||
                                                        "No email available"}
                                                </p>

                                            </div>


                                            {/* Three-dot menu */}

                                            {actions.length > 0 && (

                                                <div className="mua-action-menu">

                                                    <button
                                                        type="button"
                                                        className="mua-menu-button"
                                                        aria-label={
                                                            `Actions for ${account.full_name}`
                                                        }
                                                        aria-expanded={
                                                            openMenuId === account.id
                                                        }
                                                        onClick={() =>
                                                            setOpenMenuId(
                                                                previous =>
                                                                    previous === account.id
                                                                        ? null
                                                                        : account.id
                                                            )
                                                        }
                                                        disabled={actionLoading}
                                                    >

                                                        <MoreVertical size={22} />

                                                    </button>

                                                    {openMenuId === account.id && (

                                                        <div className="mua-menu-dropdown">

                                                            {actions.includes("suspend") && (

                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        openActionDialog(
                                                                            account,
                                                                            "suspend"
                                                                        )
                                                                    }
                                                                >

                                                                    <Ban size={17} />

                                                                    Suspend Account

                                                                </button>

                                                            )}

                                                            {actions.includes("unsuspend") && (

                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        openActionDialog(
                                                                            account,
                                                                            "unsuspend"
                                                                        )
                                                                    }
                                                                >

                                                                    <CheckCircle size={17} />

                                                                    Unsuspend Account

                                                                </button>

                                                            )}

                                                            {actions.includes("delete") && (

                                                                <button
                                                                    type="button"
                                                                    className="mua-menu-danger"
                                                                    onClick={() =>
                                                                        openActionDialog(
                                                                            account,
                                                                            "delete"
                                                                        )
                                                                    }
                                                                >

                                                                    <Trash2 size={17} />

                                                                    Delete Account

                                                                </button>

                                                            )}

                                                            {actions.includes("retry") && (

                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        openActionDialog(
                                                                            account,
                                                                            "retry"
                                                                        )
                                                                    }
                                                                >

                                                                    <RefreshCw size={17} />

                                                                    Retry Deletion

                                                                </button>

                                                            )}

                                                        </div>

                                                    )}

                                                </div>

                                            )}

                                        </div>


                                        {/* Account category and status */}

                                        <div className="mua-user-details">

                                            <span className="mua-user-category">

                                                {CATEGORY_LABELS[
                                                    account.category
                                                ] ||
                                                    CATEGORY_LABELS[
                                                        account.role
                                                    ] ||
                                                    "Unknown"}

                                            </span>

                                            <span
                                                className={
                                                    `mua-status-badge ${
                                                        deletionPending
                                                            ? "mua-status-deleting"
                                                            : `mua-status-${account.account_status}`
                                                    }`
                                                }
                                            >

                                                {deletionPending
                                                    ? "Deletion Pending"
                                                    : STATUS_LABELS[
                                                        account.account_status
                                                    ] || "Unknown"}

                                            </span>

                                        </div>


                                        {/* Joined date */}

                                        <div className="mua-user-footer">

                                            <span>

                                                Joined: {
                                                    formatDate(
                                                        account.created_at
                                                    )
                                                }

                                            </span>

                                            {account.role === "user_admin" && (

                                                <span className="mua-protected-label">

                                                    Protected Account

                                                </span>

                                            )}

                                        </div>

                                    </article>

                                );

                            })}

                        </div>

                    )}


                    {/* Pagination */}

                    {!loading &&
                        !error &&
                        totalUsers > 0 && (

                        <div className="mua-pagination">

                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() =>
                                    setPage(previous =>
                                        Math.max(1, previous - 1)
                                    )
                                }
                                aria-label="Previous page"
                            >

                                <ChevronLeft size={20} />

                            </button>

                            <span>

                                Page {page} of {totalPages}

                            </span>

                            <button
                                type="button"
                                disabled={page >= totalPages}
                                onClick={() =>
                                    setPage(previous =>
                                        Math.min(
                                            totalPages,
                                            previous + 1
                                        )
                                    )
                                }
                                aria-label="Next page"
                            >

                                <ChevronRight size={20} />

                            </button>

                        </div>

                    )}

                </section>

            </main>


            {/* Account action confirmation dialog */}

            <dialog
                ref={dialogRef}
                className="mua-dialog"
                aria-labelledby="mua-dialog-title"
                onCancel={event => {

                    event.preventDefault();

                    closeActionDialog();

                }}
            >

                {selectedUser && (

                    <form
                        className="mua-dialog-content"
                        onSubmit={handleConfirmAction}
                    >

                        <div className="mua-dialog-header">

                            <div
                                className={
                                    `mua-dialog-icon ${
                                        selectedAction === "unsuspend"
                                            ? "mua-dialog-icon-success"
                                            : "mua-dialog-icon-warning"
                                    }`
                                }
                            >

                                <ActionIcon size={30} />

                            </div>

                            <h2 id="mua-dialog-title">

                                {actionTitles[selectedAction]}

                            </h2>

                        </div>


                        {/* Selected account */}

                        <div className="mua-dialog-user">

                            <UserRound size={23} />

                            <div>

                                <strong>
                                    {selectedUser.full_name}
                                </strong>

                                <p>{selectedUser.email}</p>

                            </div>

                        </div>

                        <p className="mua-dialog-description">

                            {actionDescriptions[selectedAction]}

                        </p>


                        {/* Suspension / unsuspension reason */}

                        {!isDeletionAction && (

                            <div className="mua-reason-field">

                                <label htmlFor="mua-action-reason">

                                    Reason

                                    {selectedAction === "suspend"
                                        ? " (Required)"
                                        : " (Optional)"}

                                </label>

                                <textarea
                                    id="mua-action-reason"
                                    value={reason}
                                    onChange={event =>
                                        setReason(event.target.value)
                                    }
                                    placeholder="Enter reason..."
                                    rows={4}
                                    maxLength={1000}
                                    required={
                                        selectedAction === "suspend"
                                    }
                                    disabled={actionLoading}
                                />

                                <span className="mua-character-count">

                                    {reason.length}/1000

                                </span>

                            </div>

                        )}


                        {/* Permanent deletion acknowledgement */}

                        {isDeletionAction && (

                            <div className="mua-delete-warning">

                                <p>

                                    <AlertTriangle size={18} />

                                    This action cannot be undone.

                                </p>

                                <label className="mua-confirm-checkbox">

                                    <input
                                        type="checkbox"
                                        checked={confirmed}
                                        onChange={event =>
                                            setConfirmed(
                                                event.target.checked
                                            )
                                        }
                                        disabled={actionLoading}
                                    />

                                    <span>

                                        I understand and confirm
                                        permanent account deletion.

                                    </span>

                                </label>

                            </div>

                        )}


                        {/* Action error */}

                        {actionError && (

                            <div
                                className="mua-dialog-error"
                                role="alert"
                            >

                                <AlertCircle size={18} />

                                <span>{actionError}</span>

                            </div>

                        )}


                        {/* Confirmation buttons */}

                        <div className="mua-dialog-buttons">

                            <button
                                type="button"
                                className="mua-cancel-button"
                                onClick={closeActionDialog}
                                disabled={actionLoading}
                            >

                                Cancel

                            </button>

                            <button
                                type="submit"
                                className={
                                    selectedAction === "unsuspend"
                                        ? "mua-confirm-button mua-confirm-success"
                                        : "mua-confirm-button mua-confirm-danger"
                                }
                                disabled={confirmDisabled}
                            >

                                {actionLoading ? (

                                    <>

                                        <RefreshCw
                                            size={17}
                                            className="mua-spinner"
                                        />

                                        Processing...

                                    </>

                                ) : (

                                    actionTitles[selectedAction]

                                )}

                            </button>

                        </div>

                    </form>

                )}

            </dialog>

        </div>

    );

}
