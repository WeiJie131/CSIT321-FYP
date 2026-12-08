import BackButton from "../../components/BackButton";
import { useEffect, useState } from "react";
import { useParams, useLocation } from "react-router-dom";
import { Copy } from "lucide-react";

import { API_URL } from "../../config/api";
import { submitContribution } from "../../services/contributionService";

import "../../styles/enthusiast/SuggestEdit.css";

const sharedSections = [
  { value: "overview", label: "Overview" },
  { value: "history", label: "History" },
  { value: "fun_facts", label: "Fun Facts" },
  { value: "location_in_garden", label: "Location in Garden" }
];

const plantSections = [
  { value: "flowers", label: "Flowers" },
  { value: "fruit", label: "Fruit" },
  { value: "foliage", label: "Foliage" },
  { value: "geographic_origin", label: "Geographic Origin" }
];

const architectureSections = [
  { value: "design_features", label: "Design Features" },
  { value: "significance", label: "Cultural Significance" },
  { value: "plaque_information", label: "Plaque Information" }
];

function SuggestEdit() {
  const { classCode } = useParams();

  const location = useLocation();
  const returnTo = location.state?.from || "/camera";
  const returnLabel = returnTo === "/camera"
    ? "Back to Camera"
    : "Back to Storycard";

  const [storycard, setStorycard] = useState(null);
  const [sectionName, setSectionName] = useState("overview");
  const [proposedText, setProposedText] = useState("");
  const [referenceUrl, setReferenceUrl] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Load the published storycard
  useEffect(() => {
    const controller = new AbortController();

    async function loadStorycard() {
      try {
        const response = await fetch(
          `${API_URL}/api/storycards/by-class/${encodeURIComponent(classCode)}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Unable to load this storycard.");
        }

        const result = await response.json();
        setStorycard(result.storycard);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadStorycard();

    return () => controller.abort();
  }, [classCode]);

  // Display the appropriate sections for plants or architecture
  const sections = storycard?.record_type === "plant"
    ? [...sharedSections, ...plantSections]
    : [...sharedSections, ...architectureSections];

  const currentText = storycard?.[sectionName] || "";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!proposedText.trim()) {
      setError("Please enter your suggested information.");
      return;
    }

    if (proposedText.trim() === currentText.trim()) {
      setError("Your suggestion is the same as the current information.");
      return;
    }

    setSubmitting(true);

    try {
      await submitContribution({
        storycardId: storycard.id,
        sectionName,
        proposedText: proposedText.trim(),
        referenceUrl: referenceUrl.trim()
      });

      setSuccess(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <main className="suggest-edit-page">Loading storycard...</main>;
  }

  if (!storycard) {
    return (
      <main className="suggest-edit-page">
        <p>{error || "Storycard not found."}</p>
        <BackButton
          to={returnTo}
          label={returnLabel}
        />
      </main>
    );
  }

  if (storycard.record_type !== "plant") {
    return (
      <main className="suggest-edit-page">
        <p>Plant Enthusiasts can only suggest edits to plant storycards.</p>
        <BackButton
          to={returnTo}
          label={returnLabel}
        />
      </main>
    );
  }

  return (
    <div className="suggest-edit-page">
      <header className="suggest-edit-header">
        <BackButton
          to={returnTo}
          label={returnLabel}
        />
        <h1>Suggest an Edit</h1>
      </header>

      <main className="suggest-edit-content">
        <h2>{storycard.name}</h2>

        {storycard.scientific_name && (
          <p className="suggest-edit-scientific">
            <i>{storycard.scientific_name}</i>
          </p>
        )}

        {success ? (
          <div className="suggest-edit-success">
            <h3>Suggestion Submitted!</h3>
            <p>
              Your contribution has been submitted for review
              by a Platform Manager.
            </p>
            <p>Status: Pending</p>

            <BackButton
              to={returnTo}
              label={returnLabel}
            />
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <label htmlFor="edit-section">
              Which section would you like to edit?
            </label>

            <select
              id="edit-section"
              value={sectionName}
              onChange={(event) => {
                setSectionName(event.target.value);
                setProposedText("");
                setError("");
              }}
            >
              {sections.map((section) => (
                <option key={section.value} value={section.value}>
                  {section.label}
                </option>
              ))}
            </select>

            <label>Current Information</label>

            <div className="suggest-edit-copy-group">
              <div className="suggest-edit-original">
                {currentText || "No information has been added yet."}
              </div>

              <div className="suggest-edit-copy-actions">
                <button
                  type="button"
                  className="suggest-edit-use-draft"
                  onClick={() => setProposedText(currentText)}
                  disabled={!currentText}
                >
                  <Copy size={14} strokeWidth={1.8} />
                  <span>Copy Information</span>
                </button>
              </div>
            </div>

            <label htmlFor="proposed-text">
              Your Suggested Information
            </label>

            <textarea
              id="proposed-text"
              value={proposedText}
              onChange={(event) => setProposedText(event.target.value)}
              placeholder="Enter your suggested replacement..."
              rows={6}
              maxLength={10000}
              required
            />

            <label htmlFor="reference-url">
              Reference URL (Optional)
            </label>

            <input
              id="reference-url"
              type="url"
              value={referenceUrl}
              onChange={(event) => setReferenceUrl(event.target.value)}
              placeholder="https://..."
              maxLength={2000}
            />

            {error && (
              <p className="suggest-edit-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Suggestion"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}

export default SuggestEdit;
