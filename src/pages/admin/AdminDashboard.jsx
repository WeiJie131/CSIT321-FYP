import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    ClipboardCheck,
    Users,
    History,
    ArrowRight,
    ChevronRight,
    Search,
    SlidersHorizontal,
    UserRound,
    RefreshCw
} from "lucide-react";

import Header from "../../components/Header";
import Sidebar from "../../components/Sidebar";

import { useAuth } from "../../context/AuthContext";

import {
    getAdminDashboard,
    getAdminUsers
} from "../../services/adminService";

import "../../styles/Home.css";
import "../../styles/admin/AdminDashboard.css";

const categories = [
    { value: "all", label: "All Users" },
    { value: "local", label: "Locals" },
    { value: "tourist", label: "Tourists" },
    {
        value: "plant_enthusiast",
        label: "Plant Enthusiasts"
    },
    {
        value: "platform_manager",
        label: "Platform Managers"
    }
];

const accountLabels = {
    local: "Local",
    tourist: "Tourist",
    plant_enthusiast: "Plant Enthusiast",
    platform_manager: "Platform Manager",
    user_admin: "User Admin"
};

const statusLabels = {
    active: "Active",
    pending: "Pending",
    suspended: "Suspended",
    rejected: "Rejected"
};

export default function AdminDashboard() {

    const navigate = useNavigate();

    const { profile } = useAuth();

    const [isSidebarOpen, setIsSidebarOpen] =
        useState(false);

    // Dashboard statistics
    const [dashboard, setDashboard] =
        useState(null);

    const [dashboardLoading, setDashboardLoading] =
        useState(true);

    const [dashboardError, setDashboardError] =
        useState("");

    // User accounts
    const [users, setUsers] = useState([]);

    const [totalUsers, setTotalUsers] =
        useState(0);

    const [usersLoading, setUsersLoading] =
        useState(true);

    const [usersError, setUsersError] =
        useState("");

    // Search and filters
    const [search, setSearch] = useState("");

    const [category, setCategory] =
        useState("all");

    const [status, setStatus] =
        useState("all");

    const [showFilters, setShowFilters] =
        useState(false);

    // Refresh dashboard
    const [refreshKey, setRefreshKey] =
        useState(0);

    // Retrieve dashboard statistics
    useEffect(() => {

        let active = true;

        async function loadDashboard() {

            setDashboardLoading(true);
            setDashboardError("");

            try {

                const result =
                    await getAdminDashboard();

                if (active) {
                    setDashboard(result);
                }

            } catch (error) {

                if (active) {

                    setDashboardError(
                        error.message ||
                        "Unable to load dashboard."
                    );
                }

            } finally {

                if (active) {
                    setDashboardLoading(false);
                }
            }
        }

        loadDashboard();

        return () => {
            active = false;
        };

    }, [refreshKey]);

    // Retrieve user accounts whenever filters change
    useEffect(() => {

        const controller = new AbortController();

        let active = true;

        setUsersLoading(true);
        setUsersError("");

        // Delay search requests while the user is typing
        const timer = setTimeout(async () => {

            try {

                const result = await getAdminUsers({
                    search: search.trim(),
                    category,
                    status,
                    page: 1,
                    limit: 5,
                    signal: controller.signal
                });

                if (!active) return;

                setUsers(result.users || []);

                setTotalUsers(
                    result.pagination?.totalUsers || 0
                );

            } catch (error) {

                if (
                    !active ||
                    error.name === "AbortError"
                ) {
                    return;
                }

                setUsers([]);

                setTotalUsers(0);

                setUsersError(
                    error.message ||
                    "Unable to load user accounts."
                );

            } finally {

                if (active) {
                    setUsersLoading(false);
                }
            }

        }, 350);

        return () => {

            active = false;

            clearTimeout(timer);

            controller.abort();
        };

    }, [
        search,
        category,
        status,
        refreshKey
    ]);

    function refreshDashboard() {

        setRefreshKey(previous => previous + 1);
    }

    function clearFilters() {

        setSearch("");
        setCategory("all");
        setStatus("all");
    }

    function openManageUsers() {

        const params = new URLSearchParams({
            search: search.trim(),
            category,
            status
        });

        navigate(
            `/admin/users?${params.toString()}`
        );
    }

    const pendingApplications =
        dashboard?.pendingApplications ?? 0;

    return (

        <div className="admin-dashboard-page">

            <Header
                onMenuClick={() =>
                    setIsSidebarOpen(true)
                }
            />

            <Sidebar
                isOpen={isSidebarOpen}
                onClose={() =>
                    setIsSidebarOpen(false)
                }
            />

            <main className="admin-dashboard-content">

                {/* Welcome section */}

                <section className="admin-welcome">

                    <div className="admin-welcome-top">

                        <p className="admin-eyebrow">
                            User Administration
                        </p>

                        <button
                            type="button"
                            className="admin-refresh-button"
                            onClick={refreshDashboard}
                            disabled={
                                dashboardLoading ||
                                usersLoading
                            }
                            aria-label="Refresh dashboard"
                        >
                            <RefreshCw
                                size={20}
                                className={
                                    dashboardLoading
                                        ? "admin-spinning"
                                        : ""
                                }
                            />
                        </button>

                    </div>

                    <h1>
                        Welcome,{" "}
                        {profile?.full_name ||
                            "User Admin"}
                    </h1>

                    <p className="admin-welcome-description">
                        Manage user accounts and applications.
                    </p>

                </section>

                {/* Quick Actions */}

                <section className="admin-quick-actions">

                    <h2>Quick Actions</h2>

                    {dashboardError && (

                        <div
                            className="admin-error-message"
                            role="alert"
                        >
                            {dashboardError}
                        </div>

                    )}

                    <div className="admin-action-grid">

                        {/* Plant Enthusiast Applications */}

                        <button
                            type="button"
                            className="admin-action-card"
                            onClick={() =>
                                navigate("/admin/applications")
                            }
                        >

                            <div className="admin-action-top">

                                <ClipboardCheck size={30} />

                                {!dashboardLoading &&
                                    !dashboardError &&
                                    pendingApplications > 0 && (

                                        <span className="admin-pending-badge">
                                            {pendingApplications} Pending
                                        </span>

                                    )}

                            </div>

                            <h3>
                                Review Plant Enthusiast
                                Applications
                            </h3>

                            <p>
                                {dashboardLoading
                                    ? "Loading applications..."
                                    : dashboardError
                                        ? "Count unavailable"
                                        : pendingApplications === 0
                                            ? "No pending applications"
                                            : "Review pending requests"}
                            </p>

                            <ArrowRight
                                size={19}
                                className="admin-action-arrow"
                            />

                        </button>

                        {/* Manage User Accounts */}

                        <button
                            type="button"
                            className="admin-action-card"
                            onClick={() =>
                                navigate("/admin/users")
                            }
                        >

                            <div className="admin-action-top">

                                <Users size={30} />

                            </div>

                            <h3>
                                Manage User Accounts
                            </h3>

                            <p>
                                View and manage registered users
                            </p>

                            <ArrowRight
                                size={19}
                                className="admin-action-arrow"
                            />

                        </button>

                        {/* Activity Logs */}

                        <button
                            type="button"
                            className="
                                admin-action-card
                                admin-action-wide
                            "
                            onClick={() =>
                                navigate("/admin/activity-logs")
                            }
                        >

                            <History size={30} />

                            <div className="admin-action-wide-text">

                                <h3>View Activity Logs</h3>

                                <p>
                                    Monitor administrative activities
                                </p>

                            </div>

                            <ChevronRight size={22} />

                        </button>

                    </div>

                </section>

                {/* User Accounts Preview */}

                <section className="admin-users-panel">

                    <div className="admin-panel-heading">

                        <h2>User Accounts</h2>

                        {!usersLoading && !usersError && (

                            <span>
                                {totalUsers}{" "}
                                {totalUsers === 1
                                    ? "account"
                                    : "accounts"}
                            </span>

                        )}

                    </div>

                    {/* Search and Filter */}

                    <div className="admin-search-row">

                        <div className="admin-search-box">

                            <Search size={19} />

                            <input
                                type="search"
                                placeholder="Search name or email"
                                aria-label="Search user accounts"
                                value={search}
                                maxLength={200}
                                onChange={event =>
                                    setSearch(event.target.value)
                                }
                            />

                        </div>

                        <button
                            type="button"
                            className={
                                `admin-filter-button ${status !== "all"
                                    ? "admin-filter-active"
                                    : ""
                                }`
                            }
                            aria-expanded={showFilters}
                            onClick={() =>
                                setShowFilters(previous => !previous)
                            }
                        >

                            <SlidersHorizontal size={18} />

                            <span>Filter</span>

                        </button>

                    </div>

                    {/* Account Status Filter */}

                    {showFilters && (

                        <div className="admin-filter-panel">

                            <label htmlFor="admin-account-status">
                                Account Status
                            </label>

                            <select
                                id="admin-account-status"
                                value={status}
                                onChange={event =>
                                    setStatus(event.target.value)
                                }
                            >

                                <option value="all">
                                    All Statuses
                                </option>

                                <option value="active">
                                    Active
                                </option>

                                <option value="pending">
                                    Pending
                                </option>

                                <option value="suspended">
                                    Suspended
                                </option>

                                <option value="rejected">
                                    Rejected
                                </option>

                            </select>

                            <button
                                type="button"
                                className="admin-clear-filters"
                                onClick={clearFilters}
                            >
                                Clear all filters
                            </button>

                        </div>

                    )}

                    {/* Category Filters */}

                    <div
                        className="admin-category-tabs"
                        aria-label="Account categories"
                    >

                        {categories.map(item => (

                            <button
                                key={item.value}
                                type="button"
                                className={
                                    `admin-category-tab ${category === item.value
                                        ? "admin-category-active"
                                        : ""
                                    }`
                                }
                                aria-pressed={
                                    category === item.value
                                }
                                onClick={() =>
                                    setCategory(item.value)
                                }
                            >
                                {item.label}
                            </button>

                        ))}

                    </div>

                    {/* User Account List */}

                    <div
                        className="admin-user-list"
                        aria-busy={usersLoading}
                    >

                        {usersLoading ? (

                            <div
                                className="admin-list-message"
                                role="status"
                            >

                                <RefreshCw
                                    size={23}
                                    className="admin-spinning"
                                />

                                <p>Loading user accounts...</p>

                            </div>

                        ) : usersError ? (

                            <div
                                className="admin-list-message"
                                role="alert"
                            >

                                <p>{usersError}</p>

                                <button
                                    type="button"
                                    className="admin-retry-button"
                                    onClick={refreshDashboard}
                                >
                                    Try Again
                                </button>

                            </div>

                        ) : users.length === 0 ? (

                            <div className="admin-list-message">

                                <Users size={32} />

                                <h3>No accounts found</h3>

                                <p>
                                    Try a different search or filter.
                                </p>

                                <button
                                    type="button"
                                    className="admin-clear-filters"
                                    onClick={clearFilters}
                                >
                                    Clear filters
                                </button>

                            </div>

                        ) : (

                            users.map(user => (

                                <div
                                    key={user.id}
                                    className="admin-user-row"
                                >

                                    <div className="admin-user-avatar">
                                        <UserRound size={22} />
                                    </div>

                                    <div className="admin-user-info">

                                        <h3>
                                            {user.full_name ||
                                                "Unknown User"}
                                        </h3>

                                        <p>
                                            {accountLabels[user.category] ||
                                                user.role}
                                        </p>

                                    </div>

                                    <span
                                        className={
                                            `admin-status-badge admin-status-${user.account_status
                                            }`
                                        }
                                    >
                                        {statusLabels[user.account_status] ||
                                            user.account_status}
                                    </span>

                                </div>

                            ))

                        )}

                    </div>

                    {/* View All Accounts */}
                    {!usersLoading && !usersError && totalUsers > 0 && (
                        <p className="admin-preview-count">
                            Showing {users.length} of {totalUsers} accounts
                        </p>
                    )}

                    <button
                        type="button"
                        className="admin-view-all-button"
                        onClick={openManageUsers}
                    >

                        View All User Accounts

                        <ArrowRight size={18} />

                    </button>

                </section>

            </main>

        </div>

    );
}