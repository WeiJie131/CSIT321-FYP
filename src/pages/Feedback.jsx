import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, MessageSquareText } from "lucide-react";

import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import BottomNavbar from "../components/BottomNavbar";

import { submitFeedback } from "../services/feedbackService";

import "../styles/MemberPages.css";

const MAX_LENGTH = 2000;

function Feedback() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [comments, setComments] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!comments.trim()) {
      setError("Please enter your feedback before submitting.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await submitFeedback(comments.trim());
      setSubmitted(true);
      setComments("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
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
        <h1>Feedback Form</h1>

        <p className="member-page-subtitle">
          Have suggestions for improvement? Leave us your feedback!
        </p>

        {submitted ? (
          /* Success message */
          <div className="feedback-success" role="status">
            <CheckCircle2 size={42} />

            <h2>Feedback submitted successfully</h2>

            <p>
              Thank you for helping us improve GardenLens.
            </p>

            <div className="feedback-success-actions">
              <button
                type="button"
                className="member-primary-button"
                onClick={() => setSubmitted(false)}
              >
                Submit More Feedback
              </button>

              <Link to="/" className="member-secondary-button">
                Back to Home
              </Link>
            </div>
          </div>
        ) : (
          /* Feedback form */
          <form className="feedback-form" onSubmit={handleSubmit}>
            <label htmlFor="feedback-comments">
              <MessageSquareText size={19} />
              Your comments
            </label>

            <textarea
              id="feedback-comments"
              value={comments}
              onChange={(event) => {
                setComments(event.target.value);
                if (error) setError("");
              }}
              maxLength={MAX_LENGTH}
              rows={7}
              placeholder="Tell us what you liked, what could be better, or any problems you faced..."
              disabled={submitting}
            />

            <p className="feedback-count">
              {comments.length}/{MAX_LENGTH}
            </p>

            {error && (
              <p className="member-page-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="member-primary-button"
              disabled={submitting || !comments.trim()}
            >
              {submitting ? "Submitting..." : "Submit Feedback"}
            </button>
          </form>
        )}
      </main>

      <BottomNavbar />
    </div>
  );
}

export default Feedback;
