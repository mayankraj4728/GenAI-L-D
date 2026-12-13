import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";

export default function ReviewDashboard({
  submissions,
  selectedSubmission,
  selectedSubmissionId,
  onSelectSubmission,
  reviews,
  onRefresh,
  setError
}) {
  const [editableFeedback, setEditableFeedback] = useState({});
  const [draftBusy, setDraftBusy] = useState(false);
  const [approvingId, setApprovingId] = useState("");

  useEffect(() => {
    const initial = {};
    for (const r of reviews) {
      initial[r._id] = r.status === "approved" ? r.finalFeedback : r.draftFeedback;
    }
    setEditableFeedback(initial);
  }, [reviews]);

  async function handleGenerateDraft() {
    if (!selectedSubmissionId || draftBusy) return;
    setDraftBusy(true);
    setError("");
    try {
      await api(`/submissions/${selectedSubmissionId}/reviews`, "POST");
      await onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setDraftBusy(false);
    }
  }

  async function handleApprove(reviewId) {
    const finalText = (editableFeedback[reviewId] || "").trim();
    if (!finalText || approvingId) return;
    setApprovingId(reviewId);
    setError("");
    try {
      await api(`/reviews/${reviewId}/approve`, "PATCH", {
        finalFeedback: finalText
      });
      await onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setApprovingId("");
    }
  }

  return (
    <>
      <h1>Project review dashboard</h1>

      <section className="panel">
        <label>
          Select submission
          <select
            value={selectedSubmissionId}
            onChange={(e) => onSelectSubmission(e.target.value)}
          >
            <option value="">Choose a submission</option>
            {submissions.map((s) => (
              <option key={s._id} value={s._id}>
                {s.projectName} ({s.status})
              </option>
            ))}
          </select>
        </label>

        {selectedSubmission && (
          <>
            <p>
              <span
                className={
                  selectedSubmission.status === "reviewed" ? "tag approved" : "tag"
                }
              >
                {selectedSubmission.status}
              </span>
              <strong>Rubric:</strong>{" "}
              {selectedSubmission.rubricId?.title || "Assigned rubric"}
            </p>
            <p>
              <strong>Summary:</strong> {selectedSubmission.summary}
            </p>
            {selectedSubmission.codeExcerpt ? (
              <pre className="code">{selectedSubmission.codeExcerpt}</pre>
            ) : (
              <p>
                <em>No code excerpt submitted.</em>
              </p>
            )}
            <div className="actions">
              <button type="button" disabled={draftBusy} onClick={handleGenerateDraft}>
                {draftBusy
                  ? "Generating AI draft..."
                  : reviews.length > 0
                  ? "Generate Comparison Draft"
                  : "Generate AI Draft Review"}
              </button>
            </div>
          </>
        )}
      </section>

      <h2>Reviews ({reviews.length})</h2>
      <div className="cards">
        {reviews.map((r) => (
          <article key={r._id}>
            <span className={r.status === "approved" ? "tag approved" : "tag"}>
              {r.status}
            </span>
            <small>{new Date(r.createdAt).toLocaleString()}</small>
            <h3>AI Draft Feedback</h3>
            <p className="notes">{r.draftFeedback}</p>

            {r.status === "approved" ? (
              <>
                <h3>Instructor-Approved Feedback</h3>
                <p className="notes">{r.finalFeedback}</p>
              </>
            ) : (
              <>
                <label>
                  Edit feedback before explicit approval
                  <textarea
                    rows={7}
                    value={editableFeedback[r._id] ?? r.draftFeedback}
                    onChange={(e) =>
                      setEditableFeedback((prev) => ({
                        ...prev,
                        [r._id]: e.target.value
                      }))
                    }
                  />
                </label>
                <div className="actions">
                  <button
                    type="button"
                    disabled={
                      approvingId === r._id ||
                      !(editableFeedback[r._id] ?? r.draftFeedback).trim()
                    }
                    onClick={() => handleApprove(r._id)}
                  >
                    {approvingId === r._id
                      ? "Approving..."
                      : "Approve & Release Feedback"}
                  </button>
                </div>
              </>
            )}
          </article>
        ))}
      </div>
      {selectedSubmission && !reviews.length && (
        <p>No reviews generated for this submission yet.</p>
      )}
    </>
  );
}
