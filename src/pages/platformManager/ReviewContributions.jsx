import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, RefreshCw, FilePenLine } from "lucide-react";

import Header from "../../components/Header";
import Sidebar from "../../components/Sidebar";
import Pagination from "../../components/Pagination";

import {
    approveContribution,
    getPlatformManagerContributions,
    rejectContribution
} from "../../services/platformManagerService";

import "../../styles/Home.css";
import "../../styles/admin/AdminDashboard.css";
import "../../styles/platformManager/PlatformManagerDashboard.css";

const statusTabs = [
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" }
];

const actionFilters = [
    { value: "all", label: "All Types" },
    { value: "add", label: "New Storycard" },
    { value: "edit", label: "Storycard Edit" }
];

const PAGE_SIZE = 10;

export default function ReviewContributions() {
    const navigate = useNavigate();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const [status, setStatus] = useState("pending");
    const [actionType, setActionType] = useState("all");
    const [contributions, setContributions] = useState([]);
    const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalContributions, setTotalContributions] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busyId, setBusyId] = useState(null);
    const [rejectingId, setRejectingId] = useState(null);
    const [rejectReason, setRejectReason] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        let active = true;

        async function load() {
            setLoading(true);
            setError("");

            try {
                const result = await getPlatformManagerContributions({
                    status,
                    actionType,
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
                setTotalContributions(
                    result.pagination?.totalContributions ??
                        (result.contributions || []).length
                );
                setCounts(result.counts || { pending: 0, approved: 0, rejected: 0 });

                if (page > nextTotalPages) {
                    setPage(nextTotalPages);
                    return;
                }

                setContributions(result.contributions || []);
            } catch (err) {
                if (!active || err.name === "AbortError") return;
                setError(err.message || "Unable to load contributions.");
            } finally {
                if (active) setLoading(false);
            }
        }

        load();

        return () => {
            active = false;
            controller.abort();
        };
    }, [status, actionType, page, refreshKey]);

    async function handleApprove(id) {
        setBusyId(id);
        setError("");
        setNotice("");

        try {
            const result = await approveContribution(id);
            setNotice(result.message || "Contribution approved.");
            setRefreshKey((k) => k + 1);
        } catch (err) {
            setError(err.message || "Unable to approve contribution.");
        } finally {
            setBusyId(null);
        }
    }

    async function handleRejectSubmit(id) {
        if (!rejectReason.trim()) {
            setError("Please provide a reason for rejecting this contribution.");
            return;
        }

        setBusyId(id);
        setError("");
        setNotice("");

        try {
            const result = await rejectContribution(id, rejectReason);
            setNotice(result.message || "Contribution rejected.");
            setRejectingId(null);
            setRejectReason("");
            setRefreshKey((k) => k + 1);
        } catch (err) {
            setError(err.message || "Unable to reject contribution.");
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
                        aria-label="Refresh contributions"
                    >
                        <RefreshCw
                            size={18}
                            className={loading ? "admin-spinning" : ""}
                        />
                    </button>
                </div>

                <h1 className="pm-subpage-title">
                    Approve Storycard Additions & Changes
                </h1>
                <p className="pm-subpage-subtitle">
                    Review new storycards and suggested edits submitted by Plant Enthusiasts.
                </p>

                <div className="admin-category-tabs" style={{ marginBottom: "8px" }}>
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
                                setRejectingId(null);
                                setNotice("");
                                setError("");
                            }}
                        >
                            {tab.label} ({counts[tab.value] ?? 0})
                        </button>
                    ))}
                </div>

                <div className="admin-category-tabs" style={{ marginBottom: "16px" }}>
                    {actionFilters.map((filter) => (
                        <button
                            key={filter.value}
                            type="button"
                            className={`admin-category-tab ${
                                actionType === filter.value ? "admin-category-active" : ""
                            }`}
                            onClick={() => {
                                setActionType(filter.value);
                                setPage(1);
                            }}
                        >
                            {filter.label}
                        </button>
                    ))}
                </div>

                {notice && (
                    <div className="pm-feedback-banner" role="status">
                        {notice}
                    </div>
                )}

                {error && (
                    <div className="admin-error-message" role="alert">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="pm-item-card">
                        <div className="admin-list-message" role="status">
                            <RefreshCw size={23} className="admin-spinning" />
                            <p>Loading contributions...</p>
                        </div>
                    </div>
                ) : contributions.length === 0 ? (
                    <div className="pm-item-card">
                        <div className="admin-list-message">
                            <FilePenLine size={32} />
                            <h3>No {status} submissions</h3>
                            <p>
                                Storycard additions and edit suggestions will appear here.
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="pm-card-list">
                        {contributions.map((item) => {
                            const isAddition = item.action_type === "add";
                            const draft = item.proposed_storycard;

                            return (
                                <article key={item.id} className="pm-item-card">
                                    <div className="pm-item-header">
                                        <div>
                                            <h3>
                                                {item.storycard_name}
                                                {item.class_code
                                                    ? ` (${item.class_code})`
                                                    : ""}
                                            </h3>
                                            <p className="pm-item-meta">
                                                <strong>
                                                    {isAddition
                                                        ? "Add New Storycard"
                                                        : `Change: ${(item.section_name || "section").replaceAll("_", " ")}`}
                                                </strong>{" "}
                                                · By {item.submitter_name}
                                            </p>
                                        </div>

                                        <span
                                            className={`admin-status-badge ${
                                                item.status === "approved"
                                                    ? "admin-status-active"
                                                    : item.status === "rejected"
                                                        ? "admin-status-rejected"
                                                        : "admin-status-pending"
                                            }`}
                                        >
                                            {item.status}
                                        </span>
                                    </div>

                                    {isAddition && draft ? (
                                        <div className="pm-diff-block">
                                            <span className="pm-diff-label">
                                                Proposed New Storycard
                                            </span>
                                            {draft.scientific_name && (
                                                <p className="pm-item-meta" style={{ marginBottom: "6px" }}>
                                                    Scientific name: <i>{draft.scientific_name}</i>
                                                </p>
                                            )}
                                            {draft.location_in_garden && (
                                                <p className="pm-item-meta" style={{ marginBottom: "6px" }}>
                                                    Location: {draft.location_in_garden}
                                                </p>
                                            )}
                                            <p className="pm-diff-text">
                                                {draft.overview || item.proposed_text}
                                            </p>
                                            {draft.fun_facts && (
                                                <p className="pm-diff-text" style={{ marginTop: "8px" }}>
                                                    <strong>Fun Facts:</strong> {draft.fun_facts}
                                                </p>
                                            )}
                                        </div>
                                    ) : (
                                        <>
                                            {item.original_text && (
                                                <div className="pm-diff-block">
                                                    <span className="pm-diff-label">
                                                        Current Text
                                                    </span>
                                                    <p className="pm-diff-text">
                                                        {item.original_text}
                                                    </p>
                                                </div>
                                            )}

                                            <div className="pm-diff-block">
                                                <span className="pm-diff-label">
                                                    Proposed Change
                                                </span>
                                                <p className="pm-diff-text">
                                                    {item.proposed_text}
                                                </p>
                                            </div>
                                        </>
                                    )}

                                    {item.reference_url && (
                                        <a
                                            href={item.reference_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="pm-reference-link"
                                        >
                                            Reference: {item.reference_url}
                                        </a>
                                    )}

                                    {item.rejection_reason && (
                                        <p
                                            className="pm-item-meta"
                                            style={{ marginTop: "8px", color: "#a33434" }}
                                        >
                                            Rejection reason: {item.rejection_reason}
                                        </p>
                                    )}

                                    {item.status === "pending" && (
                                        <>
                                            <div className="pm-action-row">
                                                <button
                                                    type="button"
                                                    className="pm-btn-primary"
                                                    disabled={busyId === item.id}
                                                    onClick={() => handleApprove(item.id)}
                                                >
                                                    {busyId === item.id
                                                        ? "Processing..."
                                                        : isAddition
                                                            ? "Approve & Add Storycard"
                                                            : "Approve & Publish Change"}
                                                </button>

                                                <button
                                                    type="button"
                                                    className="pm-btn-danger"
                                                    disabled={busyId === item.id}
                                                    onClick={() => {
                                                        setRejectingId(
                                                            rejectingId === item.id ? null : item.id
                                                        );
                                                        setRejectReason("");
                                                    }}
                                                >
                                                    Reject
                                                </button>
                                            </div>

                                            {rejectingId === item.id && (
                                                <div className="pm-reject-box">
                                                    <textarea
                                                        rows={3}
                                                        placeholder="Enter reason for rejection..."
                                                        value={rejectReason}
                                                        onChange={(e) =>
                                                            setRejectReason(e.target.value)
                                                        }
                                                    />
                                                    <div className="pm-action-row">
                                                        <button
                                                            type="button"
                                                            className="pm-btn-danger"
                                                            disabled={busyId === item.id}
                                                            onClick={() =>
                                                                handleRejectSubmit(item.id)
                                                            }
                                                        >
                                                            Confirm Rejection
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="pm-btn-secondary"
                                                            onClick={() => setRejectingId(null)}
                                                        >
                                                            Cancel
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}

                {!loading && totalContributions > 0 && (
                    <Pagination
                        variant="dark"
                        page={page}
                        totalPages={totalPages}
                        totalItems={totalContributions}
                        onPageChange={setPage}
                    />
                )}
            </main>
        </div>
    );
}
