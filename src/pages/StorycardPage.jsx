import BackButton from "../components/BackButton";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Leaf, Landmark, Pencil } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getStorycardById, getStorycardImageUrl } from "../services/storycardService";


import "../styles/StorycardPage.css";
import FindOutMore from "../components/FindOutMore";
import BookmarkButton from "../components/BookmarkButton";
import ShareStorycard from "../components/ShareStorycard";
import StorycardMap from "../components/StorycardMap";

const plantSections = [
  { key: "overview", title: "Overview" },
  { key: "flowers", title: "Flowers" },
  { key: "fruit", title: "Fruit" },
  { key: "foliage", title: "Foliage" },
  { key: "history", title: "History" },
  { key: "fun_facts", title: "Fun Facts!" },
  { key: "geographic_origin", title: "Geographic Origin" }
];

const architectureSections = [
  { key: "overview", title: "Overview" },
  { key: "history", title: "History" },
  { key: "design_features", title: "Design Features" },
  { key: "significance", title: "Significance" },
  { key: "plaque_information", title: "Plaque Information" },
  { key: "fun_facts", title: "Fun Facts!" }
];

function StorycardPage() {
  const { id } = useParams();
  const { isPlantEnthusiast } = useAuth();

  const [storycard, setStorycard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadStorycard() {
      setLoading(true);
      setError("");
      setStorycard(null);

      try {
        const data = await getStorycardById(
          id,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setStorycard(data);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message || "Unable to load storycard.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadStorycard();

    return () => controller.abort();
  }, [id]);

  const isArchitecture =
    storycard?.record_type?.toLowerCase() === "architecture";

  const sections = isArchitecture
    ? architectureSections
    : plantSections;

  return (
    <main className="storycard-page">
      <div className="gardenlens-back-row">
        <BackButton />
      </div>

      {loading ? (
        <p className="storycard-page-message">
          Loading storycard...
        </p>
      ) : error ? (
        <p className="storycard-page-message" role="alert">
          {error}
        </p>
      ) : storycard ? (
        <article className="storycard-page-content">

          <div className="storycard-page-image">
            {storycard.image_path ? (
              <img
                src={getStorycardImageUrl(storycard.image_path)}
                alt={storycard.name}
              />
            ) : isArchitecture ? (
              <Landmark size={55} />
            ) : (
              <Leaf size={55} />
            )}
          </div>

          <div className="storycard-page-heading">
            <div className="storycard-page-title-row">
              <h1>{storycard.name}</h1>

              <div className="storycard-page-actions">
                {isPlantEnthusiast && !isArchitecture && storycard.class_code && (
                  <Link
                    to={`/storycards/${storycard.class_code}/suggest-edit`}
                    state={{ from: `/storycards/${storycard.id}` }}
                    className="storycard-page-edit"
                    aria-label="Suggest an edit"
                    title="Suggest an edit"
                  >
                    <Pencil size={19} />
                  </Link>
                )}

                {/* Save to Favourites (logged-in users only) */}
                <BookmarkButton storycardId={storycard.id} />
              </div>
            </div>

            {storycard.scientific_name && (
              <p className="storycard-page-scientific">
                {storycard.scientific_name}
              </p>
            )}

            <p className="storycard-page-type">
              {isArchitecture ? "Architecture" : "Plant"}
            </p>

            {storycard.location_in_garden && (
              <p className="storycard-page-location">
                Location: {storycard.location_in_garden}
              </p>
            )}
          </div>

          <div className="storycard-page-sections">
            {sections
              .filter(
                (section) =>
                  typeof storycard[section.key] === "string" &&
                  storycard[section.key].trim()
              )
              .map((section) => (
                <section
                  key={section.key}
                  className="storycard-page-section"
                >
                  <h2>{section.title}</h2>
                  <p>{storycard[section.key]}</p>
                </section>
              ))}
          </div>

          <StorycardMap
              storycardId={storycard.id}
              name={storycard.name}
          />
          
          <FindOutMore
            name={storycard.name}
            scientificName={storycard.scientific_name}
            recordType={storycard.record_type}
          />

          <ShareStorycard
            storycard={storycard}
            image={
              storycard.image_path
                ? getStorycardImageUrl(storycard.image_path)
                : null
            }
          />

        </article>
      ) : (
        <p className="storycard-page-message">
          Storycard not found.
        </p>
      )}
    </main>
  );
}

export default StorycardPage;
