
import { useEffect, useRef, useState } from "react";
import { ChevronsUp, ChevronsDown, Pencil } from "lucide-react";
import { API_URL } from "../config/api";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

import "../styles/StorycardSheet.css";
import FindOutMore from "./FindOutMore";
import BookmarkButton from "./BookmarkButton";
import ShareStorycard from "./ShareStorycard";
import StorycardMap from "./StorycardMap";


function StoryCardSheet({
  prediction,
  displayName,
  image,
  onRetake,
  quizMode = false,
  quizStorycard = null
}) {
  const navigate = useNavigate();
  const { isPlantEnthusiast } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [loadedStorycard, setStorycard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const swipeStart = useRef(null);

  // Quiz mode uses the already fetched published storycard.
  const storycard = quizMode ? quizStorycard : loadedStorycard;

  // Extract Z1.5 from Z1.5_Couroupita_Guianensis for recognition.
  const classCode = quizMode
    ? quizStorycard?.class_code
    : prediction?.class_name?.match(/^Z\d+\.\d+/)?.[0];

  useEffect(() => {
    if (quizMode) return;

    if (!classCode) {
      setLoading(false);
      setMessage("No matching storycard was found.");
      return;
    }

    const controller = new AbortController();

    setLoading(true);
    setStorycard(null);
    setMessage("");

    async function loadStorycard() {
      try {
        const response = await fetch(
          `${API_URL}/api/storycards/by-class/${classCode}`,
          { signal: controller.signal }
        );

        if (response.status === 404) {
          setMessage("This storycard has not been published yet.");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load storycard.");
        }

        const result = await response.json();
        setStorycard(result.storycard);
      } catch (error) {
        if (error.name !== "AbortError") {
          setMessage(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadStorycard();

    return () => controller.abort();
  }, [classCode, quizMode]);

  // Record where the swipe starts.
  function startSwipe(event) {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    swipeStart.current = {
      x: event.clientX,
      y: event.clientY
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  // Expand only on upward swipe; collapse only on downward swipe.
  function finishSwipe(event, direction) {
    if (!swipeStart.current) return;

    const differenceY = event.clientY - swipeStart.current.y;
    const differenceX = event.clientX - swipeStart.current.x;

    swipeStart.current = null;

    if (
      Math.abs(differenceY) < 50 ||
      Math.abs(differenceY) < Math.abs(differenceX)
    ) {
      return;
    }

    if (direction === "up" && differenceY < 0) {
      setExpanded(true);
    }

    if (direction === "down" && differenceY > 0) {
      setExpanded(false);
    }
  }

  const sections = !storycard ? [] : [
    { title: "Overview", value: storycard.overview },
    { title: "Flowers", value: storycard.flowers },
    { title: "Fruit", value: storycard.fruit },
    { title: "Foliage", value: storycard.foliage },
    { title: "History", value: storycard.history },
    { title: "Fun Facts", value: storycard.fun_facts },
    { title: "Geographic Origin", value: storycard.geographic_origin },
    { title: "Design Features", value: storycard.design_features },
    { title: "Cultural Significance", value: storycard.significance },
    { title: "Plaque Information", value: storycard.plaque_information },
    { title: "Location in Garden", value: storycard.location_in_garden }
  ].filter(section =>
    typeof section.value === "string" && section.value.trim()
  );

  return (
    <div
      className={`storycard-sheet ${expanded ? "expanded" : ""}${quizMode ? " quiz-storycard-sheet" : ""}`}
      role="region"
      aria-label="GardenLens storycard"
    >
      {!expanded ? (
        quizMode ? (
          <button
            type="button"
            className="quiz-storycard-preview"
            onPointerDown={startSwipe}
            onPointerUp={event => finishSwipe(event, "up")}
            onPointerCancel={() => { swipeStart.current = null; }}
            onClick={() => setExpanded(true)}
            aria-label="Expand related storycard"
            aria-expanded={false}
          >
            <span className="storycard-swipe-instruction">
              <ChevronsUp size={27} className="swipe-up-icon" />
              <strong>SWIPE UP TO EXPLORE</strong>
              <small>Discover the story behind your find</small>
            </span>
          </button>
        ) : (
        <div
          className="storycard-preview"
          onPointerDown={startSwipe}
          onPointerUp={event => finishSwipe(event, "up")}
          onPointerCancel={() => { swipeStart.current = null; }}
        >
          <div className="storycard-drag-handle" />

          <div className="storycard-preview-info">
            {image && (
              <img src={image} alt="Recognised subject" />
            )}

            <div className="storycard-preview-text">
              <span className="storycard-match-label">
                IT'S A MATCH!
              </span>

              <h2>{displayName}</h2>

              {storycard?.scientific_name && (
                <p><i>{storycard.scientific_name}</i></p>
              )}

              <small>
                Match score: {(prediction.confidence * 100).toFixed(1)}%
              </small>
            </div>

            <div className="storycard-preview-actions">
              {/* Save to Favourites (logged-in users only) */}
              <BookmarkButton storycardId={storycard?.id} />

              <button
                type="button"
                className="storycard-retake"
                onPointerDown={event => event.stopPropagation()}
                onClick={onRetake}
              >
                Retake
              </button>
            </div>
          </div>

          <div className="storycard-swipe-instruction">
            <ChevronsUp size={30} className="swipe-up-icon" />
            <strong>SWIPE UP TO EXPLORE</strong>
            <small>Discover the story behind your find</small>
          </div>
        </div>
        )
      ) : (
        <>
          <div
            className="storycard-expanded-handle"
            role={quizMode ? "button" : undefined}
            tabIndex={quizMode ? 0 : undefined}
            aria-label={quizMode ? "Collapse related storycard" : undefined}
            aria-expanded={quizMode ? true : undefined}
            onClick={quizMode ? () => setExpanded(false) : undefined}
            onKeyDown={quizMode ? event => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                setExpanded(false);
              }
            } : undefined}
            onPointerDown={startSwipe}
            onPointerUp={event => finishSwipe(event, "down")}
            onPointerCancel={() => { swipeStart.current = null; }}
          >
            <div className="storycard-drag-handle" />
            <ChevronsDown size={23} />
            <small>Swipe down to collapse</small>
          </div>

          <div className="storycard-expanded-content">
            {image && (
              <img
                src={image}
                alt={quizMode ? storycard?.name || "Quiz subject" : "Recognised subject"}
                className="storycard-hero-image"
              />
            )}

            <div className="storycard-title-row">
              <h1>{storycard?.name || displayName}</h1>

              {isPlantEnthusiast && storycard?.record_type === "plant" && classCode && (
                <button
                  type="button"
                  className="storycard-edit-icon"
                  onClick={() =>
                    navigate(`/storycards/${classCode}/suggest-edit`)
                  }
                  aria-label="Suggest an edit"
                  title="Suggest an edit"
                >
                  <Pencil size={20} strokeWidth={1.8} />
                </button>
              )}

              {/* Save to Favourites (logged-in users only) */}
              <BookmarkButton storycardId={storycard?.id} />
            </div>

            {storycard?.scientific_name && (
              <p className="storycard-scientific-name">
                <i>{storycard.scientific_name}</i>
              </p>
            )}

            {!quizMode && loading && <p>Loading storycard...</p>}

            {!quizMode && !loading && message && <p>{message}</p>}

            {sections.map(section => (
              <section key={section.title} className="storycard-section">
                <h2>{section.title}</h2>
                <p>{section.value}</p>
              </section>
            ))}

            {!quizMode && (
                <StorycardMap
                    storycardId={storycard.id}
                    name={storycard.name}
                />
            )}

            {storycard && (
              <>
                <FindOutMore
                  name={storycard.name}
                  scientificName={storycard.scientific_name}
                  recordType={storycard.record_type}
                />

                <ShareStorycard
                  storycard={storycard}
                  image={image}
                />
              </>
            )}

          </div>
        </>
      )}
    </div>
  );
}

export default StoryCardSheet;
