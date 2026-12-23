import { useEffect, useRef, useState } from "react";
import { Leaf } from "lucide-react";

import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import BackButton from "../components/BackButton";
import StorycardSheet from "../components/StorycardSheet";

import { API_URL } from "../config/api";
import { getStorycardImageUrl } from "../services/storycardService";

import "../styles/Home.css";
import "../styles/Quiz.css";

// Temporary question bank. The class code links each question to a
// published GardenLens storycard and its image in Supabase.
const QUESTIONS = [
  {
    classCode: "Z1.5",
    question: "Why is the Cannonball Tree named after a cannonball?",
    options: [
      "Its flowers are shaped like cannonballs",
      "Its large, round, woody fruits resemble cannonballs",
      "Its trunk looks like a cannon",
      "Its leaves are round like cannonballs"
    ],
    correctIndex: 1,
    explanation:
      "The Cannonball Tree produces large, round, woody fruits that resemble cannonballs. These fruits grow directly from its trunk."
  },
  {
    classCode: "Z1.6",
    question: "Which orchid is Singapore's national flower?",
    options: [
      "Dendrobium",
      "Phalaenopsis",
      "Vanda Miss Joaquim",
      "Cattleya"
    ],
    correctIndex: 2,
    explanation:
      "Vanda Miss Joaquim is Singapore's national flower. It is a hybrid orchid recognised as a symbol of the country."
  }
];

function QuizQuestion({ question, onNext, sidebarOpen }) {
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [storycard, setStorycard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const nextButtonRef = useRef(null);

  const answered = selectedAnswer !== null;
  const isCorrect = selectedAnswer === question.correctIndex;

  useEffect(() => {
    const controller = new AbortController();

    async function loadStorycard() {
      try {
        const response = await fetch(
          `${API_URL}/api/storycards/by-class/${question.classCode}`,
          { signal: controller.signal }
        );

        if (response.status === 404) {
          throw new Error("This storycard has not been published yet.");
        }

        if (!response.ok) {
          throw new Error("Unable to load the storycard.");
        }

        const result = await response.json();

        if (!result.storycard) {
          throw new Error("Storycard unavailable.");
        }

        if (!controller.signal.aborted) {
          setStorycard(result.storycard);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message || "Unable to load the storycard.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadStorycard();
    return () => controller.abort();
  }, [question.classCode, retry]);

  const imageUrl =
    storycard?.image_path && !imageFailed
      ? getStorycardImageUrl(storycard.image_path)
      : null;

  function retryStorycard() {
    setLoading(true);
    setError("");
    setStorycard(null);
    setImageFailed(false);
    setRetry(value => value + 1);
  }

  function chooseAnswer(index) {
    if (!answered) {
      setSelectedAnswer(index);
    }
  }

  useEffect(() => {
    if (answered && nextButtonRef.current) {
      // Keep the answer explanation and next action reachable on small screens.
      nextButtonRef.current.scrollIntoView({
        block: "nearest",
        behavior: "instant"
      });
    }
  }, [answered, storycard]);

  return (
    <>
      <main className={`quiz-content ${answered && storycard ? "quiz-has-sheet" : ""}`}>
        <p className="quiz-label">Quiz</p>
        <h1 className="quiz-question">{question.question}</h1>

        <div className="quiz-image">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt="Plant featured in this quiz"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="quiz-image-placeholder">
              <Leaf size={36} aria-hidden="true" />
              <small>{loading ? "Loading image..." : "Image unavailable"}</small>
            </div>
          )}
        </div>

        <div className="quiz-options" role="group" aria-label="Choose an answer">
          {question.options.map((option, index) => {
            const correctOption = answered && index === question.correctIndex;
            const wrongOption = answered && index === selectedAnswer && !isCorrect;

            return (
              <button
                type="button"
                key={option}
                className={`quiz-option${correctOption ? " quiz-option-correct" : ""}${wrongOption ? " quiz-option-wrong" : ""}`}
                disabled={answered}
                aria-pressed={selectedAnswer === index}
                onClick={() => chooseAnswer(index)}
              >
                {option}
                {correctOption && <span className="quiz-option-note">Correct answer</span>}
                {wrongOption && <span className="quiz-option-note">Your answer</span>}
              </button>
            );
          })}
        </div>

        {answered && (
          <div className="quiz-result" aria-live="polite">
            <p className={`quiz-feedback ${isCorrect ? "quiz-correct" : "quiz-incorrect"}`}>
              {isCorrect ? "Correct!" : "Not quite!"}
            </p>

            {!isCorrect && (
              <p className="quiz-correct-answer">
                Correct answer: {question.options[question.correctIndex]}
              </p>
            )}

            <section className="quiz-explanation">
              <h2>Fun Fact</h2>
              <p>{question.explanation}</p>
            </section>

            <button
              ref={nextButtonRef}
              type="button"
              className="quiz-next"
              onClick={onNext}
            >
              Another Question
            </button>
          </div>
        )}

        {error && (
          <div className="quiz-storycard-status" role="status">
            <p>{error}</p>
            <button type="button" onClick={retryStorycard}>
              Try again
            </button>
          </div>
        )}

        {answered && loading && (
          <p className="quiz-storycard-status" role="status">
            Loading the related storycard...
          </p>
        )}
      </main>

      {answered && storycard && !sidebarOpen && (
        <StorycardSheet
          quizMode
          quizStorycard={storycard}
          displayName={storycard.name}
          image={imageUrl}
        />
      )}
    </>
  );
}

function Quiz() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Start with a random question; then rotate without immediate repeats.
  const [questionIndex, setQuestionIndex] = useState(
    () => Math.floor(Math.random() * QUESTIONS.length)
  );

  function nextQuestion() {
    setQuestionIndex(index => (index + 1) % QUESTIONS.length);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  return (
    <div className="quiz-page">
      <Header onMenuClick={() => setIsSidebarOpen(true)} />
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="quiz-back-bar">
        <BackButton className="gardenlens-back-button-light" />
      </div>

      <QuizQuestion
        key={questionIndex}
        question={QUESTIONS[questionIndex]}
        onNext={nextQuestion}
        sidebarOpen={isSidebarOpen}
      />
    </div>
  );
}

export default Quiz;
