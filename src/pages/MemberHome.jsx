
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StorycardSearch from "../components/StorycardSearch";

import {
  ChevronRight,
  FilePenLine,
  Heart,
  Route,
  BookOpen,
  Clock3,
  Image
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getMyContributions } from "../services/contributionService";
import { getFavourites } from "../services/favouriteService";
import { getStorycardImageUrl } from "../services/storycardService";

import "../styles/MemberHome.css";

function MemberHome() {
  const { profile, isPlantEnthusiast } = useAuth();

  const [recentContributions, setRecentContributions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recentFavourites, setRecentFavourites] = useState([]);

  // Show the three most recently saved favourites
  useEffect(() => {
    let active = true;

    getFavourites()
      .then((records) => {
        if (active) setRecentFavourites(records.slice(0, 3));
      })
      .catch(() => {
        // Keep the empty placeholders if favourites can't load
      });

    return () => {
      active = false;
    };
  }, []);

  // Only Plant Enthusiasts need their contribution history
  useEffect(() => {
    if (!isPlantEnthusiast) return;

    let active = true;

    async function loadContributions() {
      setLoading(true);

      try {
        const records = await getMyContributions();

        if (active) {
          setRecentContributions(records.slice(0, 3));
        }
      } catch {
        if (active) {
          setError("Unable to load recent contributions.");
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
  }, [isPlantEnthusiast]);

  return (
    <div className="member-home">

      <StorycardSearch />

      {/* Welcome section */}
      <section className="member-welcome">
        <p className="member-eyebrow">
          {isPlantEnthusiast
            ? "PLANT ENTHUSIAST"
            : profile?.resident_status === "tourist"
              ? "TOURIST"
              : profile?.resident_status === "local"
                ? "LOCAL"
                : "EXPLORE · DISCOVER · LEARN"}
        </p>
        <h1>Welcome, {profile?.full_name}!</h1>

        <p>
          {isPlantEnthusiast
            ? "Explore, learn and share your knowledge with GardenLens."
            : "Discover the stories behind the Gardens."}
        </p>
      </section>

      {/* My Contributions - Plant Enthusiasts only */}
      {isPlantEnthusiast && (
        <section className="member-section">
          <div className="member-section-heading">
            <h2>
              <FilePenLine size={21} />
              My Contributions
            </h2>

            <Link to="/enthusiast/contributions">
              View All <ChevronRight size={17} />
            </Link>
          </div>

          {loading && <p>Loading contributions...</p>}

          {error && <p>{error}</p>}

          {!loading && !error &&
            recentContributions.length === 0 && (
              <p className="member-empty">
                You haven't submitted any suggestions yet.
              </p>
            )}

          {!loading && !error &&
            recentContributions.map((item) => (
              <Link
                key={item.id}
                to="/enthusiast/contributions"
                className="member-contribution"
              >
                <div>
                  <h3>{item.storycards?.name || "Storycard"}</h3>
                  <p>{item.section_name.replaceAll("_", " ")}</p>
                </div>

                <span className={`member-status ${item.status}`}>
                  {item.status}
                </span>
              </Link>
            ))}
        </section>
      )}

      {/* Favourites - three most recent bookmarks */}
      <section className="member-section">
        <div className="member-section-heading">
          <h2>
            <Heart size={21} />
            Favourites
          </h2>

          <Link to="/favourites">
            View All <ChevronRight size={17} />
          </Link>
        </div>

        <div className="member-image-previews">
          {[0, 1, 2].map((slot) => {
            const favourite = recentFavourites[slot];
            const card = favourite?.storycards;

            if (!favourite) {
              return (
                <div key={slot} className="member-image-placeholder">
                  <Image size={24} />
                </div>
              );
            }

            return (
              <Link
                key={favourite.id}
                to={`/storycards/${favourite.storycard_id}`}
                className="member-image-placeholder"
                title={card?.name}
                aria-label={card?.name || "Saved storycard"}
              >
                {card?.image_path ? (
                  <img
                    src={getStorycardImageUrl(card.image_path)}
                    alt={card.name}
                  />
                ) : (
                  <Image size={24} />
                )}
              </Link>
            );
          })}
        </div>

        <p className="member-hint">
          {recentFavourites.length > 0
            ? "Your recently saved storycards."
            : "Tap the bookmark icon on a storycard to save it here."}
        </p>
      </section>

      {/* Recently Searched - Locals/Tourists */}
      {!isPlantEnthusiast && (
        <section className="member-section">
          <div className="member-section-heading">
            <h2>
              <Clock3 size={21} />
              Recently Searched
            </h2>
          </div>

          <p className="member-empty">
            Your recent plant and architecture searches
            will appear here.
          </p>
        </section>
      )}

      {/* Trail Games - all logged-in users */}
      <section className="member-section">
        <div className="member-section-heading">
          <h2>Trail Games</h2>
        </div>

        <Link to="/trails" className="member-feature">
          <div className="member-feature-image">
            <Route size={38} />
          </div>

          <div className="member-feature-info">
            <div>
              <h3>Explore the Gardens</h3>
              <p>
                Discover exciting trails and challenges
                throughout the Gardens.
              </p>
            </div>

            <ChevronRight size={22} />
          </div>
        </Link>
      </section>

      {/* Plant Quizzes - Plant Enthusiasts only */}
      {isPlantEnthusiast && (
        <section className="member-section">
          <div className="member-section-heading">
            <h2>Plant Quizzes</h2>
          </div>

          <div className="member-feature">
            <div className="member-feature-image">
              <BookOpen size={38} />
            </div>

            <div className="member-feature-info">
              <div>
                <h3>Test Your Knowledge</h3>
                <p>
                  Challenge yourself with botanical
                  questions and plant trivia.
                </p>

                <span className="member-coming-soon">
                  Coming Soon
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

    </div>
  );
}

export default MemberHome;
