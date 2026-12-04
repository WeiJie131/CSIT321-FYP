import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, MessageSquareText, RefreshCw } from "lucide-react";

import Header from "../../components/Header";
import Sidebar from "../../components/Sidebar";
import Pagination from "../../components/Pagination";

import {
    getPlatformManagerFeedback,
    markFeedbackReviewed
} from "../../services/platformManagerService";

import "../../styles/Home.css";
import "../../styles/admin/AdminDashboard.css";
import "../../styles/platformManager/PlatformManagerDashboard.css";

const statusTabs = [
    { value: "all", label: "All" },
    { value: "new", label: "New" },
    { value: "reviewed", label: "Reviewed" }
];

const roleTabs = [
    { value: "all", label: "All Senders" },
    { value: "user", label: "Users" },
    { value: "plant_enthusiast", label: "Plant Enthusiasts" }
];

const PAGE_SIZE = 10;

export default function ViewFeedback() {
    const navigate = useNavigate();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const [status, setStatus] = useState("all");
    const [role, setRole] = useState("all");
    const [feedbackList, setFeedbackList] = useState([]);
    const [counts, setCounts] = useState({
        all: 0,
        new: 0,
        reviewed: 0,
        users: 0,
        enthusiasts: 0
    });
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalFeedback, setTotalFeedback] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busyId, setBusyId] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        let active = true;

        async function load() {
            setLoading(true);
            setError("");

            try {
                const result = await getPlatformManagerFeedback({
                    status,
                    role,
                    page,
                    limit: PAGE_SIZE,
                    signal: controller.signal
                });

                if (!active) return;
                const nextTotalPages = Math.max(
                    1,
                    result.pagination?.totalPages || 1
                );
                setTotalPages(nextTotalPages);
                setTotalFeedback(
                    result.pagination?.totalFeedback ??
                        (result.feedback || []).length
                );
                setCounts(
                    result.counts || {
                        all: 0,
                        new: 0,
                        reviewed: 0,
                        users: 0,
                        enthusiasts: 0
                    }
                );

                if (page > nextTotalPages) {
                    setPage(nextTotalPages);
                    return;
                }

                setFeedbackList(result.feedback || []);
            } catch (err) {
                if (!active || err.name === "AbortError") return;
                setError(err.message || "Unable to load feedback.");
            } finally {
                if (active) setLoading(false);
            }
        }

        load();

        return () => {
            active = false;
            controller.abort();
        };
    }, [status, role, page, refreshKey]);

    async function handleMarkReviewed(id) {
        setBusyId(id);
        setError("");

        try {
            await markFeedbackReviewed(id);
            setRefreshKey((k) => k + 1);
        } catch (err) {
            setError(err.message || "Unable to update feedback status.");
        } finally {
            setBusyId(null);
        }
    }

    return (
        <div className="admin-dashboard-page">
            <Header onMenuClick={() => setIsSidebarOpen(true)} />
            <Sidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
            />

            <main className="admin-dashboard-content">
                <div className="pm-subpage-header">
                    <button
                        type="button"
                        className="pm-back-button"
                        onClick={() => navigate("/platform-manager")}
                    >
                        <ArrowLeft size={20} />
                        <span>PM Dashboard</span>
                    </button>

                    <button
                        type="button"
                        className="admin-refresh-button"
                        onClick={() => setRefreshKey((k) => k + 1)}
                        disabled={loading}
                        aria-label="Refresh feedback"
                    >
                        <RefreshCw
                            size={18}
                            className={loading ? "admin-spinning" : ""}
                        />
                    </button>
                </div>

                <h1 className="pm-subpage-title">User & Enthusiast Feedback</h1>
                <p className="pm-subpage-subtitle">
                    View all feedback submitted by users and plant enthusiasts.
                </p>

                <div className="admin-category-tabs" style={{ marginBottom: "8px" }}>
                    {roleTabs.map((tab) => (
                        <button
                            key={tab.value}
                            type="button"
                            className={`admin-category-tab ${
                                role === tab.value ? "admin-category-active" : ""
                            }`}
                            onClick={() => {
                                setRole(tab.value);
                                setPage(1);
                            }}
                        >
                            {tab.label}
                            {tab.value === "user" ? ` (${counts.users ?? 0})` : ""}
                            {tab.value === "plant_enthusiast"
                                ? ` (${counts.enthusiasts ?? 0})`
                                : ""}
                        </button>
                    ))}
                </div>

                <div className="admin-category-tabs" style={{ marginBottom: "16px" }}>
                    {statusTabs.map((tab) => (
                        <button
                            key={tab.value}
                            type="button"
                            className={`admin-category-tab ${
                                status === tab.value ? "admin-category-active" : ""
                            }`}
                            onClick={() => {
                                setStatus(tab.value);
                                setPage(1);
                            }}
                        >
                            {tab.label}
                            {tab.value === "new" ? ` (${counts.new ?? 0})` : ""}
                            {tab.value === "reviewed"
                                ? ` (${counts.reviewed ?? 0})`
                                : ""}
                        </button>
                    ))}
                </div>

                {error && (
                    <div className="admin-error-message" role="alert">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="pm-item-card">
                        <div className="admin-list-message" role="status">
                            <RefreshCw size={23} className="admin-spinning" />
                            <p>Loading feedback...</p>
                        </div>
                    </div>
                ) : feedbackList.length === 0 ? (
                    <div className="pm-item-card">
                        <div className="admin-list-message">
                            <MessageSquareText size={32} />
                            <h3>No feedback found</h3>
                            <p>
                                Feedback from users and plant enthusiasts will appear here.
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="pm-card-list">
                        {feedbackList.map((item) => (
                            <article key={item.id} className="pm-item-card">
                                <div className="pm-item-header">
                                    <div>
                                        <h3>{item.submitter_name}</h3>
                                        <p className="pm-item-meta">
                                            <strong>
                                                {item.submitter_role === "plant_enthusiast"
                                                    ? "Plant Enthusiast"
                                                    : "User"}
                                            </strong>
                                            {item.submitter_email
                                                ? ` · ${item.submitter_email}`
                                                : ""}
                                        </p>
                                        <p className="pm-item-meta">
                                            {new Date(item.created_at).toLocaleString()}
                                        </p>
                                    </div>

                                    <span
                                        className={`admin-status-badge ${
                                            item.status === "reviewed"
                                                ? "admin-status-active"
                                                : "admin-status-pending"
                                        }`}
                                    >
                                        {item.status === "reviewed" ? "Reviewed" : "New"}
                                    </span>
                                </div>

                                <div className="pm-diff-block">
                                    <p className="pm-diff-text">{item.comments}</p>
                                </div>

                                {item.status === "new" && (
                                    <div className="pm-action-row">
                                        <button
                                            type="button"
                                            className="pm-btn-primary"
                                            disabled={busyId === item.id}
                                            onClick={() => handleMarkReviewed(item.id)}
                                        >
                                            {busyId === item.id
                                                ? "Updating..."
                                                : "Mark as Reviewed"}
                                        </button>
                                    </div>
                                )}
                            </article>
                        ))}
                    </div>
                )}

                {!loading && totalFeedback > 0 && (
                    <Pagination
                        variant="dark"
                        page={page}
                        totalPages={totalPages}
                        totalItems={totalFeedback}
                        onPageChange={setPage}
                    />
                )}
            </main>
        </div>
    );
}
