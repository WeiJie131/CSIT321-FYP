import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { User } from "lucide-react";

import Header from "../../components/Header";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/BackButton";

import { getLeaderboard } from "../../services/trailService";
import { formatClock, getTrail } from "../../utils/trails";
import { getFlagUrl } from "../../utils/countryFlags";

import "../../styles/Home.css";
import "../../styles/Trails.css";

const rankLabels = { 1: "1st", 2: "2nd", 3: "3rd" };

function TrailLeaderboard() {
  const { trailId } = useParams();
  const trail = getTrail(trailId);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(trail));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!trail) return;

    let active = true;

    getLeaderboard(trailId)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [trailId, trail]);

  return (
    <div className="trail-page">
      <Header onMenuClick={() => setIsSidebarOpen(true)} />

      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="trail-back-bar">
        <BackButton />
      </div>

      <main className="trail-content trail-leaderboard">
        {!trail ? (
          <div className="trail-message">
            <p>Trail not found.</p>
            <Link to="/trails" className="trail-link">
              Back to Trail Games
            </Link>
          </div>
        ) : (
          <>
            <div className="trail-board-heading">
              <span className="trail-garden-name">{trail.title}</span>
              <h1>Leaderboard</h1>
            </div>

            {loading && <p className="trail-message">Loading leaderboard...</p>}

            {error && (
              <p className="trail-error" role="alert">
                {error}
              </p>
            )}

            {data && (
              <>
                <div className="trail-board-me">
                  <div className="trail-avatar trail-avatar-large">
                    <User size={46} />

                    {getFlagUrl(data.me.country) && (
                      <img
                        className="trail-flag"
                        src={getFlagUrl(data.me.country)}
                        alt={data.me.country}
                        title={data.me.country}
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                        }}
                      />
                    )}
                  </div>

                  {data.me.lastMs != null ? (
                    <>
                      <p>Session Time: {formatClock(data.me.lastMs)}mins</p>
                      <p>Fastest time: {formatClock(data.me.bestMs)}mins</p>
                    </>
                  ) : (
                    <p>You haven't finished this trail yet.</p>
                  )}
                </div>

                {data.leaderboard.length === 0 ? (
                  <p className="trail-message">
                    No times yet. Be the first on the leaderboard!
                  </p>
                ) : (
                  <ol className="trail-board-list">
                    {data.leaderboard.map((entry) => (
                      <li
                        key={entry.rank}
                        className={entry.isYou ? "is-you" : ""}
                      >
                        <span className={`trail-rank rank-${entry.rank}`}>
                          {rankLabels[entry.rank] || `${entry.rank}th`}
                        </span>

                        <span className="trail-avatar">
                          <User size={22} />

                          {getFlagUrl(entry.country) && (
                            <img
                              className="trail-flag"
                              src={getFlagUrl(entry.country)}
                              alt={entry.country}
                              title={entry.country}
                              onError={(event) => {
                                event.currentTarget.style.display = "none";
                              }}
                            />
                          )}
                        </span>

                        <span className="trail-board-name">
                          {entry.name}
                          {entry.isYou && <small> (You)</small>}
                        </span>

                        <span className="trail-board-time">
                          {formatClock(entry.durationMs)}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}

                <div className="trail-actions">
                  <Link to="/trails" className="trail-secondary-button trail-wide">
                    Play a Trail
                  </Link>
                </div>
              </>
            )}
          </>
        )}
      </main>

      <button
        type="button"
        className="trail-back-to-top"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      >
        back to top
      </button>
    </div>
  );
}

export default TrailLeaderboard;
