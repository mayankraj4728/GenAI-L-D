import React, { useState } from "react";
import { api } from "../services/api.js";

export default function Practice({
  profiles,
  selectedProfile,
  selectedProfileId,
  onSelectProfile,
  practiceSets,
  onUpdated,
  setError
}) {
  const [questionCount, setQuestionCount] = useState(5);
  const [rubricType, setRubricType] = useState("conceptual");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [latestFeedback, setLatestFeedback] = useState(null);
  const [genBusy, setGenBusy] = useState(false);
  const [reviewBusy, setReviewBusy] = useState(false);

  async function handleGenerate(e) {
    e.preventDefault();
    if (!selectedProfileId || genBusy) return;
    setGenBusy(true);
    setError("");
    try {
      await api("/practice/generate", "POST", {
        profileId: selectedProfileId,
        questionCount: Number(questionCount),
        rubricType
      });
      await onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setGenBusy(false);
    }
  }

  async function handleReview(e) {
    e.preventDefault();
    if (!selectedProfileId || reviewBusy) return;
    setReviewBusy(true);
    setError("");
    try {
      const saved = await api("/practice/review", "POST", {
        profileId: selectedProfileId,
        question,
        answer,
        rubricType
      });
      setLatestFeedback(saved);
      setAnswer("");
      await onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setReviewBusy(false);
    }
  }

  return (
    <>
      <h1>Practice workspace</h1>
      <section className="panel">
        <div className="formgrid">
          <label>
            Active profile
            <select
              value={selectedProfileId}
              onChange={(e) => onSelectProfile(e.target.value)}
            >
              <option value="">Select profile</option>
              {profiles.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.role} ({p.experienceLevel})
                </option>
              ))}
            </select>
          </label>
          <label>
            Interview rubric
            <select value={rubricType} onChange={(e) => setRubricType(e.target.value)}>
              <option value="conceptual">Conceptual Interview</option>
              <option value="coding">Coding Interview</option>
            </select>
          </label>
          <label>
            Question count (1–10)
            <input
              type="number"
              min="1"
              max="10"
              value={questionCount}
              onChange={(e) => setQuestionCount(e.target.value)}
            />
          </label>
        </div>
        {selectedProfile && (
          <p>
            Topics: <strong>{selectedProfile.topics.join(", ")}</strong>
          </p>
        )}
        <div className="actions">
          <button
            type="button"
            disabled={!selectedProfileId || genBusy}
            onClick={handleGenerate}
          >
            {genBusy ? "Generating questions..." : "Generate Practice Set"}
          </button>
        </div>
      </section>

      {practiceSets.length > 0 && (
        <section className="panel">
          <h2>Latest saved question set ({practiceSets[0].rubricType})</h2>
          <p className="notes">{practiceSets[0].questionsText}</p>
        </section>
      )}

      <section className="panel">
        <h2>Submit answer for AI evaluation</h2>
        <form onSubmit={handleReview}>
          <label>
            Interview question
            <input
              required
              placeholder="e.g. Explain closures in JavaScript"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
          </label>
          <label>
            Your answer
            <textarea
              required
              rows={6}
              placeholder="Write your answer here..."
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
            />
          </label>
          <div className="actions">
            <button disabled={!selectedProfileId || reviewBusy}>
              {reviewBusy ? "Evaluating answer..." : "Evaluate & Save Feedback"}
            </button>
          </div>
        </form>
      </section>

      {latestFeedback && (
        <section className="panel">
          <h2>Saved feedback</h2>
          <p>
            <strong>Question:</strong> {latestFeedback.question}
          </p>
          <p className="notes">{latestFeedback.feedback}</p>
        </section>
      )}
    </>
  );
}
