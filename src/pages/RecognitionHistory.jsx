import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, History, ImageOff } from "lucide-react";

import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import BottomNavbar from "../components/BottomNavbar";

import { getHistory } from "../services/historyService";

import "../styles/MemberPages.css";
import BackButton from "../components/BackButton";

// e.g. "3 Dec 2026, 12:47 pm"
function formatDateTime(value) {
  if (!value) return "";

  return new Date(value).toLocaleString("en-SG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function RecognitionHistory() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    getHistory()
      .then((records) => {
        if (active) setHistory(records);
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

        <h1>Recognition History</h1>

        <p className="member-page-subtitle">
          Photos you've taken and what GardenLens recognised.
        </p>

        {loading && <p>Loading history...</p>}

        {error && (
          <p className="member-page-error" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && history.length === 0 && (
          <div className="member-page-empty">
            <History size={30} />
            <p>
              No recognitions yet. Tap the camera below to identify a
              plant or landmark.
            </p>
          </div>
        )}

        <ul className="history-list">
          {history.map((item) => {
            const content = (
              <>
                <div className="history-thumbnail">
                  {item.image_data ? (
                    <img src={item.image_data} alt={`Photo of ${item.display_name}`} />
                  ) : (
                    <ImageOff size={24} />
                  )}
                </div>

                <div className="history-text">
                  <h2>{item.display_name}</h2>

                  <p className="history-date">
                    {formatDateTime(item.recognised_at)}
                  </p>

                  {item.confidence != null && (
                    <p className="history-score">
                      Match score: {(Number(item.confidence) * 100).toFixed(1)}%
                    </p>
                  )}
                </div>

                {item.storycard_id && (
                  <ChevronRight size={20} className="history-arrow" />
                )}
              </>
            );

            return (
              <li key={item.id}>
                {item.storycard_id ? (
                  <Link
                    to={`/storycards/${item.storycard_id}`}
                    className="history-item"
                  >
                    {content}
                  </Link>
                ) : (
                  <div className="history-item">{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      </main>

      <BottomNavbar />
    </div>
  );
}

export default RecognitionHistory;
