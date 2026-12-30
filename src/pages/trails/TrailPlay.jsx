import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Check, Leaf } from "lucide-react";

import Header from "../../components/Header";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/BackButton";

import { getStorycardImageUrl } from "../../services/storycardService";
import {
  getTrailSession,
  recordFoundPlant,
  startTrail
} from "../../services/trailService";
import { formatElapsed, getTrail } from "../../utils/trails";

import "../../styles/Home.css";
import "../../styles/Trails.css";

// Where each plant circle sits on the trail drawing (viewBox 360 x 420)
const VIEW_WIDTH = 360;
const VIEW_HEIGHT = 420;
const RADIUS = 50;

const SLOTS = [
  { x: 180, y: 62 },
  { x: 182, y: 205 },
  { x: 140, y: 350 }
];

// Dashed paths joining plant 1 to 2, and plant 2 to 3
const PATHS = [
  "M 130 62 C 20 62, 20 190, 132 205",
  "M 232 215 C 335 235, 340 330, 190 350"
];

// A new component instance per game, so starting "Play Again" resets
// everything (timer, notices, found plants)
function TrailPlay() {
  const { sessionId } = useParams();

  return <TrailPlayGame key={sessionId} sessionId={sessionId} />;
}

function TrailPlayGame({ sessionId }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [restarting, setRestarting] = useState(false);

  // Difference between the server clock and this device's clock
  const [clockOffset, setClockOffset] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  // Plant just scanned in the camera (sent back through navigation state)
  const scannedClass = location.state?.scannedClass || null;
  const handledScan = useRef(null);

  const applySession = useCallback((nextSession) => {
    setClockOffset(new Date(nextSession.serverNow).getTime() - Date.now());

    setSession(nextSession);
  }, []);

  // Load the game
  useEffect(() => {
    let active = true;

    getTrailSession(sessionId)
      .then((loaded) => {
        if (active) applySession(loaded);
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
  }, [sessionId, applySession]);

  // Check a plant scanned in the camera against the game
  useEffect(() => {
    if (!session || !scannedClass) return;

    // Only handle each scan once (React can run effects twice in dev)
    const scanKey = `${sessionId}:${scannedClass}`;

    if (handledScan.current === scanKey) return;

    handledScan.current = scanKey;

    // Clear the scan from the page state so a refresh doesn't repeat it
    navigate(location.pathname, { replace: true, state: null });

    const classCode = scannedClass.match(/^Z\d+\.\d+/)?.[0];

    if (!classCode) return;

    recordFoundPlant(sessionId, classCode)
      .then(({ result, session: updated }) => {
        applySession(updated);

        const plant = updated.plants.find(
          (item) => item.classCode === classCode
        );

        if (result === "completed") {
          setNotice({
            type: "success",
            text: `You found ${plant?.name}! All 3 plants found.`
          });
        } else if (result === "found") {
          setNotice({
            type: "success",
            text: `You found ${plant?.name}!`
          });
        } else if (result === "already_found") {
          setNotice({
            type: "info",
            text: "You've already found that plant. Look for the others!"
          });
        } else if (result === "not_a_target") {
          setNotice({
            type: "info",
            text: "That plant isn't one of the 3 in this game. Keep looking!"
          });
        }
      })
      .catch((err) => {
        setNotice({ type: "error", text: err.message });
      });
  }, [session, scannedClass, sessionId, navigate, location.pathname, applySession]);

  // Keep the timer ticking while the game is running
  const isRunning = session?.status === "in_progress" && !session?.expired;

  useEffect(() => {
    if (!isRunning) return;

    const timer = setInterval(() => setNow(Date.now()), 1000);

    return () => clearInterval(timer);
  }, [isRunning]);

  async function handlePlayAgain() {
    setRestarting(true);

    try {
      const next = await startTrail(session.trailId);

      navigate(`/trails/play/${next.id}`);
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setRestarting(false);
    }
  }

  function openCamera() {
    navigate("/camera", { state: { trailSessionId: sessionId } });
  }

  const trail = session ? getTrail(session.trailId) : null;
  const completed = session?.status === "completed";
  const foundCount = session?.plants.filter((plant) => plant.found).length ?? 0;

  const elapsedMs = !session
    ? 0
    : completed
      ? session.durationMs
      : Math.max(
          0,
          now + clockOffset - new Date(session.startedAt).getTime()
        );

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
        {loading && <p className="trail-message">Loading your trail...</p>}

        {!loading && error && (
          <div className="trail-message" role="alert">
            <p>{error}</p>
            <Link to="/trails" className="trail-link">
              Back to Trail Games
            </Link>
          </div>
        )}

        {!loading && session?.expired && (
          <div className="trail-message" role="alert">
            <p>This game has expired.</p>
            <Link to="/trails" className="trail-link">
              Start a new trail
            </Link>
          </div>
        )}

        {!loading && session && !session.expired && (
          <>
            <div className="trail-heading">
              <div className="trail-heading-row">
                <span className="trail-garden-name">{session.trailTitle}</span>

                <span className="trail-timer" aria-live="off">
                  {formatElapsed(elapsedMs)}
                </span>
              </div>

              <h1>{trail?.tagline || "Can you spot these plants?"}</h1>
            </div>

            {notice && (
              <p
                className={`trail-notice trail-notice-${notice.type}`}
                role="status"
              >
                {notice.text}
              </p>
            )}

            {/* The 3 plants to find, joined by a dashed trail */}
            <div className="trail-map">
              <svg
                className="trail-map-lines"
                viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
                aria-hidden="true"
              >
                {PATHS.map((path, index) => {
                  const bothFound =
                    session.plants[index]?.found &&
                    session.plants[index + 1]?.found;

                  return (
                    <path
                      key={path}
                      d={path}
                      className={bothFound ? "trail-line-done" : "trail-line"}
                    />
                  );
                })}
              </svg>

              {session.plants.map((plant, index) => {
                const slot = SLOTS[index];

                const style = {
                  left: `${((slot.x - RADIUS) / VIEW_WIDTH) * 100}%`,
                  top: `${((slot.y - RADIUS) / VIEW_HEIGHT) * 100}%`,
                  width: `${((RADIUS * 2) / VIEW_WIDTH) * 100}%`
                };

                const picture = plant.imagePath ? (
                  <img
                    src={getStorycardImageUrl(plant.imagePath)}
                    alt={plant.found ? plant.name : "A plant to find"}
                  />
                ) : (
                  // No photo uploaded yet: show the plant's name so the
                  // player still knows what to look for
                  <span className="trail-plant-fallback">
                    <Leaf size={24} />
                    <span>{plant.name}</span>
                  </span>
                );

                // Found plants open their full storycard
                return plant.found && plant.storycardId ? (
                  <Link
                    key={plant.classCode}
                    to={`/storycards/${plant.storycardId}`}
                    className={`trail-plant found ${plant.imagePath ? "" : "no-photo"}`}
                    style={style}
                    aria-label={`View the ${plant.name} storycard`}
                  >
                    {picture}
                    <span className="trail-plant-check">
                      <Check size={15} strokeWidth={3} />
                    </span>
                  </Link>
                ) : (
                  <div
                    key={plant.classCode}
                    className={`trail-plant ${plant.found ? "found" : ""} ${
                      plant.imagePath ? "" : "no-photo"
                    }`}
                    style={style}
                  >
                    {picture}
                    {plant.found && (
                      <span className="trail-plant-check">
                        <Check size={15} strokeWidth={3} />
                      </span>
                    )}
                  </div>
                );
              })}

              <span className="trail-counter">
                {foundCount} / {session.plants.length} Found
              </span>
            </div>

            <p className="trail-hint">
              Tap on a found plant to view its full storycard!
            </p>

            {completed ? (
              <div className="trail-actions">
                <button
                  type="button"
                  className="trail-primary-button trail-wide"
                  onClick={() =>
                    navigate(`/trails/${session.trailId}/leaderboard`)
                  }
                >
                  View Leaderboard
                </button>

                <button
                  type="button"
                  className="trail-secondary-button trail-wide"
                  onClick={handlePlayAgain}
                  disabled={restarting}
                >
                  {restarting ? "Starting..." : "Play Again"}
                </button>
              </div>
            ) : (
              <div className="trail-actions">
                <button
                  type="button"
                  className="trail-primary-button trail-wide"
                  onClick={openCamera}
                >
                  Scan a Plant
                </button>
              </div>
            )}

            {trail && (
              <section className="trail-about">
                <h2>About the Garden</h2>
                <p>{trail.description}</p>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default TrailPlay;
