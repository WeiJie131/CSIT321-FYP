
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, Leaf, Landmark } from "lucide-react";


import { searchStorycards, getStorycardImageUrl } from "../services/storycardService";

import "../styles/StorycardSearch.css";

function StorycardSearch() {
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const searchText = query.trim();

  useEffect(() => {
    if (!searchText) {
      setResults([]);
      setLoading(false);
      setError("");
      return;
    }

    const controller = new AbortController();

    async function loadResults() {
      setLoading(true);
      setError("");

      try {
        const storycards = await searchStorycards(
          searchText,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setResults(storycards);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError("Unable to search storycards.");
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    const timer = setTimeout(loadResults, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchText]);

  function openStorycard(storycard) {
    navigate(`/storycards/${storycard.id}`);
  }

  return (
    <section className="storycard-search">
      <div className="storycard-search-bar">
        <Search size={20} />

        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search a plant or architecture..."
          aria-label="Search plants and architecture"
          maxLength={80}
        />

        {query && (
          <button
            type="button"
            className="storycard-search-clear"
            onClick={() => setQuery("")}
            aria-label="Clear search"
          >
            <X size={19} />
          </button>
        )}
      </div>

      {searchText && (
        <div className="storycard-search-results">
          {loading ? (
            <p className="storycard-search-message">
              Searching...
            </p>
          ) : error ? (
            <p className="storycard-search-message" role="alert">
              {error}
            </p>
          ) : (
            <>
              <p className="storycard-search-count">
                {results.length}{" "}
                {results.length === 1 ? "Match" : "Matches"}
              </p>

              {results.length === 0 ? (
                <p className="storycard-search-message">
                  No matching plants or architecture found.
                </p>
              ) : (
                <div className="storycard-search-grid">
                  {results.map((storycard) => (
                    <button
                      key={storycard.id}
                      type="button"
                      className="storycard-search-item"
                      onClick={() => openStorycard(storycard)}
                    >

                      <div className="storycard-search-thumbnail">
                        {storycard.image_path ? (
                          <img
                            src={getStorycardImageUrl(storycard.image_path)}
                            alt={storycard.name}
                            loading="lazy"
                          />
                        ) : storycard.record_type === "plant" ? (
                          <Leaf size={28} />
                        ) : (
                          <Landmark size={28} />
                        )}
                      </div>

                      <span className="storycard-search-name">
                        {storycard.name}
                      </span>

                      {storycard.scientific_name && (
                        <span className="storycard-search-scientific">
                          {storycard.scientific_name}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

export default StorycardSearch;
