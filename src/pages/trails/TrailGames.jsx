import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Leaf, Trophy, Waves } from "lucide-react";

import Header from "../../components/Header";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/BackButton";

import { startTrail } from "../../services/trailService";
import { TRAILS } from "../../utils/trails";

import "../../styles/Home.css";
import "../../styles/Trails.css";

const trailIcons = {
  ginger: Leaf,
  symphony: Waves
};

// Trail Games: choose a trail to play
function TrailGames() {
  const navigate = useNavigate();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [startingId, setStartingId] = useState(null);
  const [error, setError] = useState("");

  // Each time a trail is started, the server picks 3 new plants
  async function handleStart(trailId) {
    // Ignore extra taps while a trail is already starting
    if (startingId !== null) return;

    setStartingId(trailId);
    setError("");

    try {
      const session = await startTrail(trailId);

      navigate(`/trails/play/${session.id}`);
    } catch (err) {
      setError(err.message);
      setStartingId(null);
    }
  }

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

      <main className="trail-content">
        <h1 className="trail-select-title">Trail Games</h1>

        <p className="trail-select-intro">
          Spot 3 plants as fast as you can. The timer starts as soon as you
          pick a trail, and the fastest players make the leaderboard.
        </p>

        {error && (
          <p className="trail-error" role="alert">
            {error}
          </p>
        )}

        <div className="trail-cards">
          {TRAILS.map((trail) => {
            const Icon = trailIcons[trail.id] || Leaf;

            return (
              <article key={trail.id} className="trail-card">
                <div className="trail-card-icon">
                  <Icon size={34} />
                </div>

                <h2>{trail.title}</h2>

                <p>{trail.description}</p>

                <div className="trail-card-actions">
                  <button
                    type="button"
                    className="trail-primary-button"
                    onClick={() => handleStart(trail.id)}
                    disabled={startingId === trail.id}
                  >
                    {startingId === trail.id ? "Starting..." : "Start Trail"}
                  </button>

                  <button
                    type="button"
                    className="trail-secondary-button"
                    onClick={() =>
                      navigate(`/trails/${trail.id}/leaderboard`)
                    }
                  >
                    <Trophy size={17} />
                    Leaderboard
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}

export default TrailGames;
