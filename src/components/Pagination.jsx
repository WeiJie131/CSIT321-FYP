import { ChevronLeft, ChevronRight } from "lucide-react";

function buildPageItems(currentPage, totalPages) {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const pages = [1];
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    if (start > 2) {
        pages.push("left-ellipsis");
    }

    for (let i = start; i <= end; i++) {
        pages.push(i);
    }

    if (end < totalPages - 1) {
        pages.push("right-ellipsis");
    }

    pages.push(totalPages);
    return pages;
}

export default function Pagination({
    page,
    totalPages,
    totalItems,
    onPageChange,
    variant = "light"
}) {
    if (!totalItems || totalItems <= 0) {
        return null;
    }

    const safeTotalPages = Math.max(1, totalPages || 1);
    const safePage = Math.min(Math.max(1, page || 1), safeTotalPages);
    const pageItems = buildPageItems(safePage, safeTotalPages);

    return (
        <nav
            className={`pm-pagination ${
                variant === "dark" ? "pm-pagination-dark" : ""
            }`}
            aria-label="Pagination"
        >
            <div className="pm-pagination-controls">
                <button
                    type="button"
                    className="pm-page-arrow-btn"
                    aria-label="Previous page"
                    disabled={safePage <= 1}
                    onClick={() => onPageChange(Math.max(1, safePage - 1))}
                >
                    <ChevronLeft size={18} />
                </button>

                <div className="pm-page-numbers">
                    {pageItems.map((item) =>
                        typeof item === "string" ? (
                            <span
                                key={item}
                                className="pm-page-ellipsis"
                                aria-hidden="true"
                            >
                                ...
                            </span>
                        ) : (
                            <button
                                key={item}
                                type="button"
                                className={`pm-page-number-btn ${
                                    item === safePage
                                        ? "pm-page-number-active"
                                        : ""
                                }`}
                                aria-label={`Page ${item}`}
                                aria-current={
                                    item === safePage ? "page" : undefined
                                }
                                onClick={() => onPageChange(item)}
                            >
                                {item}
                            </button>
                        )
                    )}
                </div>

                <button
                    type="button"
                    className="pm-page-arrow-btn"
                    aria-label="Next page"
                    disabled={safePage >= safeTotalPages}
                    onClick={() =>
                        onPageChange(Math.min(safeTotalPages, safePage + 1))
                    }
                >
                    <ChevronRight size={18} />
                </button>
            </div>

            <span className="pm-page-summary">
                Page {safePage} of {safeTotalPages}
            </span>
        </nav>
    );
}
