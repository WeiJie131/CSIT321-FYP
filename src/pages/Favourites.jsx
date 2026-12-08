import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Landmark, Leaf } from "lucide-react";

import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import BottomNavbar from "../components/BottomNavbar";

import { getFavourites, removeFavourite } from "../services/favouriteService";
import { getStorycardImageUrl } from "../services/storycardService";

import "../styles/MemberPages.css";
import BackButton from "../components/BackButton";

function Favourites() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [favourites, setFavourites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState(null);

  useEffect(() => {
    let active = true;

    getFavourites()
      .then((records) => {
        if (active) setFavourites(records);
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
  }, []);

  // Pressing the filled bookmark removes the storycard from Favourites
  async function handleRemove(storycardId) {
    setRemovingId(storycardId);
    setError("");

    try {
      await removeFavourite(storycardId);

      setFavourites((current) =>
        current.filter((item) => item.storycard_id !== storycardId)
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="member-page">
      <Header onMenuClick={() => setIsSidebarOpen(true)} />

      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="member-page-content">

        <div className="gardenlens-back-row">
          <BackButton />
        </div>

        <h1>Favourites</h1>

        <p className="member-page-subtitle">
          Plants and places you've bookmarked.
        </p>

        {loading && <p>Loading favourites...</p>}

        {error && (
          <p className="member-page-error" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && favourites.length === 0 && (
          <div className="member-page-empty">
            <Bookmark size={30} />
            <p>
              You haven't saved anything yet. Tap the bookmark icon on a
              storycard to save it here.
            </p>
          </div>
        )}

        <div className="favourites-grid">
          {favourites.map((item) => {
            const card = item.storycards;
            const isArchitecture = card?.record_type === "architecture";

            return (
              <article key={item.id} className="favourite-card">
                <Link
                  to={`/storycards/${item.storycard_id}`}
                  className="favourite-card-link"
                >
                  <div className="favourite-card-image">
                    {card?.image_path ? (
                      <img
                        src={getStorycardImageUrl(card.image_path)}
                        alt={card.name}
                      />
                    ) : isArchitecture ? (
                      <Landmark size={34} />
                    ) : (
                      <Leaf size={34} />
                    )}
                  </div>

                  <div className="favourite-card-text">
                    <h2>{card?.name || "Storycard"}</h2>

                    {card?.scientific_name && (
                      <p><i>{card.scientific_name}</i></p>
                    )}

                    <span className="member-tag">
                      {isArchitecture ? "Architecture" : "Plant"}
                    </span>
                  </div>
                </Link>

                <button
                  type="button"
                  className="favourite-remove"
                  onClick={() => handleRemove(item.storycard_id)}
                  disabled={removingId === item.storycard_id}
                  aria-label={`Remove ${card?.name || "storycard"} from Favourites`}
                  title="Remove from Favourites"
                >
                  <Bookmark size={19} fill="currentColor" />
                </button>
              </article>
            );
          })}
        </div>
      </main>

      <BottomNavbar />
    </div>
  );
}

export default Favourites;
