import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    FilePenLine,
    BookOpen,
    MessageSquareText,
    History,
    ArrowRight,
    Search,
    SlidersHorizontal,
    Leaf,
    Landmark,
    RefreshCw
} from "lucide-react";

import Header from "../../components/Header";
import Sidebar from "../../components/Sidebar";

import { useAuth } from "../../context/AuthContext";

import {
    getPlatformManagerDashboard,
    getPlatformManagerStorycards
} from "../../services/platformManagerService";

import "../../styles/Home.css";
import "../../styles/admin/AdminDashboard.css";

const categories = [
    { value: "all", label: "All Storycards" },
    { value: "plant", label: "Plants" },
    { value: "architecture", label: "Architecture" }
];

const recordTypeLabels = {
    plant: "Plant",
    architecture: "Architecture"
};

const statusLabels = {
    published: "Published",
    draft: "Draft"
};

export default function PlatformManagerDashboard() {
    const navigate = useNavigate();
    const { profile } = useAuth();

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    // Dashboard statistics
    const [dashboard, setDashboard] = useState(null);
    const [dashboardLoading, setDashboardLoading] = useState(true);
    const [dashboardError, setDashboardError] = useState("");

    // Storycards preview
    const [storycards, setStorycards] = useState([]);
    const [totalStorycards, setTotalStorycards] = useState(0);
    const [storycardsLoading, setStorycardsLoading] = useState(true);
    const [storycardsError, setStorycardsError] = useState("");

    // Search and filters
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("all");
    const [status, setStatus] = useState("all");
    const [showFilters, setShowFilters] = useState(false);

    // Refresh dashboard
    const [refreshKey, setRefreshKey] = useState(0);

    // Retrieve dashboard statistics
    useEffect(() => {
        let active = true;

        async function loadDashboard() {
            setDashboardLoading(true);
            setDashboardError("");

            try {
                const result = await getPlatformManagerDashboard();
                if (active) {
                    setDashboard(result);
                }
            } catch (error) {
                if (active) {
                    setDashboardError(
                        error.message || "Unable to load dashboard."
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

    // Retrieve storycards whenever filters change
    useEffect(() => {
        const controller = new AbortController();
        let active = true;

        const timer = setTimeout(async () => {
            if (!active) return;
            setStorycardsLoading(true);
            setStorycardsError("");

            try {
                const result = await getPlatformManagerStorycards({
                    search: search.trim(),
                    category,
                    status,
                    page: 1,
                    limit: 5,
                    signal: controller.signal
                });

                if (!active) return;

                setStorycards(result.storycards || []);
                setTotalStorycards(result.pagination?.totalStorycards || 0);
            } catch (error) {
                if (!active || error.name === "AbortError") {
                    return;
                }

                setStorycards([]);
                setTotalStorycards(0);
                setStorycardsError(
                    error.message || "Unable to load storycards."
                );
            } finally {
                if (active) {
                    setStorycardsLoading(false);
                }
            }
        }, 350);

        return () => {
            active = false;
            clearTimeout(timer);
            controller.abort();
        };
    }, [search, category, status, refreshKey]);

    function refreshDashboard() {
        setRefreshKey((previous) => previous + 1);
    }

    function clearFilters() {
        setSearch("");
        setCategory("all");
        setStatus("all");
    }

    function openManageStorycards() {
        const params = new URLSearchParams({
            search: search.trim(),
            category,
            status
        });
        navigate(`/platform-manager/storycards?${params.toString()}`);
    }

    const pendingContributions = dashboard?.pendingContributions ?? 0;
    const newFeedback = dashboard?.newFeedback ?? 0;

    return (
        <div className="admin-dashboard-page">
            <Header onMenuClick={() => setIsSidebarOpen(true)} />

            <Sidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
            />

            <main className="admin-dashboard-content">
                {/* Welcome section */}
                <section className="admin-welcome">
                    <div className="admin-welcome-top">
                        <p className="admin-eyebrow">
                            Platform Management
                        </p>

                        <button
                            type="button"
                            className="admin-refresh-button"
                            onClick={refreshDashboard}
                            disabled={dashboardLoading || storycardsLoading}
                            aria-label="Refresh dashboard"
                        >
                            <RefreshCw
                                size={20}
                                className={
                                    dashboardLoading ? "admin-spinning" : ""
                                }
                            />
                        </button>
                    </div>

                    <h1>
                        Welcome,{" "}
                        {profile?.full_name || "Platform Manager"}
                    </h1>

                    <p className="admin-welcome-description">
                        Approve storycard additions and changes, review user and
                        plant enthusiast feedback, and monitor activity logs.
                    </p>
                </section>

                {/* Quick Actions */}
                <section className="admin-quick-actions">
                    <h2>Quick Actions</h2>

                    {dashboardError && (
                        <div className="admin-error-message" role="alert">
                            {dashboardError}
                        </div>
                    )}

                    <div className="admin-action-grid">
                        {/* Approve Storycard Additions & Changes */}
                        <button
                            type="button"
                            className="admin-action-card"
                            onClick={() =>
                                navigate("/platform-manager/contributions")
                            }
                        >
                            <div className="admin-action-top">
                                <FilePenLine size={30} />

                                {!dashboardLoading &&
                                    !dashboardError &&
                                    pendingContributions > 0 && (
                                        <span className="admin-pending-badge">
                                            {pendingContributions} Pending
                                        </span>
                                    )}
                            </div>

                            <h3>
                                Approve Storycard Additions & Changes
                            </h3>

                            <p>
                                {dashboardLoading
                                    ? "Loading submissions..."
                                    : dashboardError
                                        ? "Count unavailable"
                                        : pendingContributions === 0
                                            ? "No pending requests"
                                            : "Review new cards & edits"}
                            </p>

                            <ArrowRight
                                size={19}
                                className="admin-action-arrow"
                            />
                        </button>

                        {/* Manage Storycards */}
                        <button
                            type="button"
                            className="admin-action-card"
                            onClick={() =>
                                navigate("/platform-manager/storycards")
                            }
                        >
                            <div className="admin-action-top">
                                <BookOpen size={30} />
                            </div>

                            <h3>Manage Storycards</h3>

                            <p>
                                View and manage published storycards
                            </p>

                            <ArrowRight
                                size={19}
                                className="admin-action-arrow"
                            />
                        </button>

                        {/* View Feedback */}
                        <button
                            type="button"
                            className="admin-action-card"
                            onClick={() =>
                                navigate("/platform-manager/feedback")
                            }
                        >
                            <div className="admin-action-top">
                                <MessageSquareText size={30} />

                                {!dashboardLoading &&
                                    !dashboardError &&
                                    newFeedback > 0 && (
                                        <span className="admin-pending-badge">
                                            {newFeedback} New
                                        </span>
                                    )}
                            </div>

                            <h3>View Feedback</h3>

                            <p>
                                {dashboardLoading
                                    ? "Loading feedback..."
                                    : "Feedback from users & plant enthusiasts"}
                            </p>

                            <ArrowRight
                                size={19}
                                className="admin-action-arrow"
                            />
                        </button>

                        {/* View Activity Logs */}
                        <button
                            type="button"
                            className="admin-action-card"
                            onClick={() =>
                                navigate("/platform-manager/activity-logs")
                            }
                        >
                            <div className="admin-action-top">
                                <History size={30} />
                            </div>

                            <h3>View Activity Logs</h3>

                            <p>
                                Storycard approvals, rejections & reviewed feedback
                            </p>

                            <ArrowRight
                                size={19}
                                className="admin-action-arrow"
                            />
                        </button>
                    </div>
                </section>

                {/* Storycards Preview */}
                <section className="admin-users-panel">
                    <div className="admin-panel-heading">
                        <h2>Storycards</h2>

                        {!storycardsLoading && !storycardsError && (
                            <span>
                                {totalStorycards}{" "}
                                {totalStorycards === 1
                                    ? "storycard"
                                    : "storycards"}
                            </span>
                        )}
                    </div>

                    {/* Search and Filter */}
                    <div className="admin-search-row">
                        <div className="admin-search-box">
                            <Search size={19} />

                            <input
                                type="search"
                                placeholder="Search name or class code"
                                aria-label="Search storycards"
                                value={search}
                                maxLength={200}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                            />
                        </div>

                        <button
                            type="button"
                            className={`admin-filter-button ${
                                status !== "all" ? "admin-filter-active" : ""
                            }`}
                            aria-expanded={showFilters}
                            onClick={() =>
                                setShowFilters((previous) => !previous)
                            }
                        >
                            <SlidersHorizontal size={18} />
                            <span>Filter</span>
                        </button>
                    </div>

                    {/* Publication Status Filter */}
                    {showFilters && (
                        <div className="admin-filter-panel">
                            <label htmlFor="pm-storycard-status">
                                Publication Status
                            </label>

                            <select
                                id="pm-storycard-status"
                                value={status}
                                onChange={(event) =>
                                    setStatus(event.target.value)
                                }
                            >
                                <option value="all">All Statuses</option>
                                <option value="published">Published</option>
                                <option value="draft">Draft</option>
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
                        aria-label="Storycard categories"
                    >
                        {categories.map((item) => (
                            <button
                                key={item.value}
                                type="button"
                                className={`admin-category-tab ${
                                    category === item.value
                                        ? "admin-category-active"
                                        : ""
                                }`}
                                aria-pressed={category === item.value}
                                onClick={() => setCategory(item.value)}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>

                    {/* Storycard List */}
                    <div
                        className="admin-user-list"
                        aria-busy={storycardsLoading}
                    >
                        {storycardsLoading ? (
                            <div
                                className="admin-list-message"
                                role="status"
                            >
                                <RefreshCw
                                    size={23}
                                    className="admin-spinning"
                                />
                                <p>Loading storycards...</p>
                            </div>
                        ) : storycardsError ? (
                            <div
                                className="admin-list-message"
                                role="alert"
                            >
                                <p>{storycardsError}</p>
                                <button
                                    type="button"
                                    className="admin-retry-button"
                                    onClick={refreshDashboard}
                                >
                                    Try Again
                                </button>
                            </div>
                        ) : storycards.length === 0 ? (
                            <div className="admin-list-message">
                                <BookOpen size={32} />
                                <h3>No storycards found</h3>
                                <p>Try a different search or filter.</p>
                                <button
                                    type="button"
                                    className="admin-clear-filters"
                                    onClick={clearFilters}
                                >
                                    Clear filters
                                </button>
                            </div>
                        ) : (
                            storycards.map((card) => (
                                <div
                                    key={card.id}
                                    className="admin-user-row"
                                >
                                    <div className="admin-user-avatar">
                                        {card.record_type === "architecture" ? (
                                            <Landmark size={20} />
                                        ) : (
                                            <Leaf size={20} />
                                        )}
                                    </div>

                                    <div className="admin-user-info">
                                        <h3>{card.name}</h3>
                                        <p>
                                            {recordTypeLabels[card.record_type] ||
                                                card.record_type}
                                            {card.class_code
                                                ? ` · ${card.class_code}`
                                                : ""}
                                        </p>
                                    </div>

                                    <span
                                        className={`admin-status-badge ${
                                            card.publication_status === "published"
                                                ? "admin-status-active"
                                                : "admin-status-pending"
                                        }`}
                                    >
                                        {statusLabels[card.publication_status] ||
                                            card.publication_status}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>

                    {/* View All Storycards */}
                    {!storycardsLoading &&
                        !storycardsError &&
                        totalStorycards > 0 && (
                            <p className="admin-preview-count">
                                Showing {storycards.length} of{" "}
                                {totalStorycards} storycards
                            </p>
                        )}

                    <button
                        type="button"
                        className="admin-view-all-button"
                        onClick={openManageStorycards}
                    >
                        View All Storycards
                        <ArrowRight size={18} />
                    </button>
                </section>
            </main>
        </div>
    );
}
