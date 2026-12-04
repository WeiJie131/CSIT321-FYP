import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
    ArrowLeft,
    BookOpen,
    Leaf,
    Landmark,
    RefreshCw,
    Search
} from "lucide-react";

import Header from "../../components/Header";
import Sidebar from "../../components/Sidebar";
import Pagination from "../../components/Pagination";

import {
    getPlatformManagerStorycards,
    updateStorycardStatus
} from "../../services/platformManagerService";

import "../../styles/Home.css";
import "../../styles/admin/AdminDashboard.css";
import "../../styles/platformManager/PlatformManagerDashboard.css";

const categories = [
    { value: "all", label: "All Storycards" },
    { value: "plant", label: "Plants" },
    { value: "architecture", label: "Architecture" }
];

const PAGE_SIZE = 10;

export default function ManageStorycards() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const [search, setSearch] = useState(searchParams.get("search") || "");
    const [category, setCategory] = useState(
        searchParams.get("category") || "all"
    );
    const [status, setStatus] = useState(searchParams.get("status") || "all");
    const [storycards, setStorycards] = useState([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalStorycards, setTotalStorycards] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busyId, setBusyId] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        let active = true;

        const timer = setTimeout(async () => {
            if (!active) return;
            setLoading(true);
            setError("");

            try {
                const result = await getPlatformManagerStorycards({
                    search: search.trim(),
                    category,
                    status,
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
                setTotalStorycards(result.pagination?.totalStorycards || 0);

                if (page > nextTotalPages) {
                    setPage(nextTotalPages);
                    return;
                }

                setStorycards(result.storycards || []);
            } catch (err) {
                if (!active || err.name === "AbortError") return;
                setError(err.message || "Unable to load storycards.");
            } finally {
                if (active) setLoading(false);
            }
        }, 250);

        return () => {
            active = false;
            clearTimeout(timer);
            controller.abort();
        };
    }, [search, category, status, page, refreshKey]);

    async function handleToggleStatus(card) {
        const nextStatus =
            card.publication_status === "published" ? "draft" : "published";

        setBusyId(card.id);
        setError("");
        setNotice("");

        try {
            const result = await updateStorycardStatus(card.id, nextStatus);
            setNotice(result.message || "Storycard updated.");
            setRefreshKey((k) => k + 1);
        } catch (err) {
            setError(err.message || "Unable to update storycard.");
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
                        aria-label="Refresh storycards"
                    >
                        <RefreshCw
                            size={18}
                            className={loading ? "admin-spinning" : ""}
                        />
                    </button>
                </div>

                <h1 className="pm-subpage-title">Manage Storycards</h1>
                <p className="pm-subpage-subtitle">
                    View storycard publication status and manage visibility.
                </p>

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

                <section className="admin-users-panel">
                    <div className="admin-search-row">
                        <div className="admin-search-box">
                            <Search size={19} />
                            <input
                                type="search"
                                placeholder="Search name or class code"
                                aria-label="Search storycards"
                                value={search}
                                maxLength={200}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                            />
                        </div>

                        <select
                            aria-label="Filter by status"
                            value={status}
                            onChange={(e) => {
                                setStatus(e.target.value);
                                setPage(1);
                            }}
                            style={{
                                padding: "8px 10px",
                                borderRadius: "9px",
                                border: "1px solid #c7cebc",
                                backgroundColor: "#e1e8d9",
                                color: "#143d2c",
                                fontSize: "12px",
                                fontWeight: 500
                            }}
                        >
                            <option value="all">All Status</option>
                            <option value="published">Published</option>
                            <option value="draft">Draft</option>
                        </select>
                    </div>

                    <div className="admin-category-tabs">
                        {categories.map((item) => (
                            <button
                                key={item.value}
                                type="button"
                                className={`admin-category-tab ${
                                    category === item.value
                                        ? "admin-category-active"
                                        : ""
                                }`}
                                onClick={() => {
                                    setCategory(item.value);
                                    setPage(1);
                                }}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>

                    <div className="admin-user-list">
                        {loading ? (
                            <div className="admin-list-message" role="status">
                                <RefreshCw size={23} className="admin-spinning" />
                                <p>Loading storycards...</p>
                            </div>
                        ) : storycards.length === 0 ? (
                            <div className="admin-list-message">
                                <BookOpen size={32} />
                                <h3>No storycards found</h3>
                                <p>Try a different search or filter.</p>
                            </div>
                        ) : (
                            storycards.map((card) => (
                                <div key={card.id} className="admin-user-row">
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
                                            {card.class_code}
                                            {card.scientific_name
                                                ? ` · ${card.scientific_name}`
                                                : ""}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        className={
                                            card.publication_status === "published"
                                                ? "pm-btn-secondary"
                                                : "pm-btn-primary"
                                        }
                                        disabled={busyId === card.id}
                                        onClick={() => handleToggleStatus(card)}
                                    >
                                        {busyId === card.id
                                            ? "Saving..."
                                            : card.publication_status === "published"
                                                ? "Unpublish"
                                                : "Publish"}
                                    </button>
                                </div>
                            ))
                        )}
                    </div>

                    {!loading && !error && totalStorycards > 0 && (
                        <Pagination
                            page={page}
                            totalPages={totalPages}
                            totalItems={totalStorycards}
                            onPageChange={setPage}
                        />
                    )}
                </section>
            </main>
        </div>
    );
}
