
import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import Header from "../../components/Header";
import Sidebar from "../../components/Sidebar";
import BottomNavbar from "../../components/BottomNavbar";

import { getMyContributions } from "../../services/contributionService";

import "../../styles/enthusiast/Contributions.css";
import BackButton from "../../components/BackButton";

const filters = ["All", "Pending", "Approved", "Rejected"];

const sectionLabels = {
  overview: "Overview",
  flowers: "Flowers",
  fruit: "Fruit",
  foliage: "Foliage",
  geographic_origin: "Geographic Origin",
  history: "History",
  fun_facts: "Fun Facts",
  location_in_garden: "Location in Garden",
  design_features: "Design Features",
  significance: "Cultural Significance",
  plaque_information: "Plaque Information"
};

function Contributions() {
  const [contributions, setContributions] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState("All");
  const [expandedId, setExpandedId] = useState(null);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadContributions() {
      try {
        const records = await getMyContributions();

        if (active) {
          setContributions(records);
        }
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadContributions();

    return () => {
      active = false;
    };
  }, []);

  // Filter submissions by review status
  const filteredContributions = contributions.filter((item) => {
    if (selectedFilter === "All") return true;

    return item.status === selectedFilter.toLowerCase();
  });

  function formatDate(date) {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-SG", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  return (
    <div className="contributions-page">
      <Header onMenuClick={() => setIsSidebarOpen(true)} />

      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="contributions-content">

        <div className="gardenlens-back-row">
          <BackButton />
        </div>

        <h1>My Contributions</h1>

        <p className="contributions-subtitle">
          Track the suggestions you've shared with GardenLens.
        </p>

        {/* Status filters */}
        <div className="contributions-filters">
          {filters.map((filter) => (
            <button
              key={filter}
              type="button"
              className={
                selectedFilter === filter ? "active" : ""
              }
              onClick={() => setSelectedFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>

        {loading && <p>Loading contributions...</p>}

        {error && (
          <p className="contributions-error" role="alert">
            {error}
          </p>
        )}

        {!loading && !error &&
          filteredContributions.length === 0 && (
            <p className="contributions-empty">
              No contributions found.
            </p>
          )}

        {/* Contribution list */}
        {!loading && !error &&
          filteredContributions.map((item) => (
            <article
              key={item.id}
              className="contribution-card"
            >
              <div className="contribution-card-top">
                <h2>
                  {item.storycards?.name || "Storycard"}
                </h2>

                <span
                  className={`contribution-status ${item.status}`}
                >
                  {item.status}
                </span>
              </div>

              <p className="contribution-section">
                {sectionLabels[item.section_name] ||
                  item.section_name}
              </p>

              <p className="contribution-date">
                Submitted {formatDate(item.created_at)}
              </p>

              <button
                type="button"
                className="contribution-details-button"
                aria-expanded={expandedId === item.id}
                onClick={() =>
                  setExpandedId(
                    expandedId === item.id ? null : item.id
                  )
                }
              >
                {expandedId === item.id
                  ? "Hide Details"
                  : "View Details"}

                {expandedId === item.id
                  ? <ChevronUp size={18} />
                  : <ChevronDown size={18} />}
              </button>

              {/* Expanded contribution details */}
              {expandedId === item.id && (
                <div className="contribution-details">
                  <h3>Original Information</h3>
                  <p>
                    {item.original_text ||
                      "No information was previously available."}
                  </p>

                  <h3>Proposed Information</h3>
                  <p>{item.proposed_text}</p>

                  {item.reference_url && (
                    <>
                      <h3>Reference</h3>
                      <a
                        href={item.reference_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View Reference
                      </a>
                    </>
                  )}

                  {item.reviewed_at && (
                    <p className="contribution-date">
                      Reviewed {formatDate(item.reviewed_at)}
                    </p>
                  )}

                  {item.status === "rejected" &&
                    item.rejection_reason && (
                      <>
                        <h3>Reason for Rejection</h3>
                        <p>{item.rejection_reason}</p>
                      </>
                    )}
                </div>
              )}
            </article>
          ))}
      </main>

      <BottomNavbar />
    </div>
  );
}

export default Contributions;
