import React, { useEffect, useState } from "react";
import { api } from "./services/api.js";
import SetupPage from "./pages/SetupPage.jsx";
import ReviewDashboard from "./pages/ReviewDashboard.jsx";

export default function App() {
  const [page, setPage] = useState("Review");
  const [rubrics, setRubrics] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selectedSubmissionId, setSelectedSubmissionId] = useState("");
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadAll() {
    const [rubricList, submissionList] = await Promise.all([
      api("/rubrics"),
      api("/submissions")
    ]);
    setRubrics(rubricList);
    setSubmissions(submissionList);
    if (
      submissionList.length > 0 &&
      !submissionList.some((s) => s._id === selectedSubmissionId)
    ) {
      setSelectedSubmissionId(submissionList[0]._id);
    }
  }

  async function loadReviews(submissionId) {
    if (!submissionId) {
      setReviews([]);
      return;
    }
    const list = await api(`/submissions/${submissionId}/reviews`);
    setReviews(list);
  }

  useEffect(() => {
    setLoading(true);
    loadAll()
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedSubmissionId) return;
    loadReviews(selectedSubmissionId).catch((e) => setError(e.message));
  }, [selectedSubmissionId]);

  const selectedSubmission =
    submissions.find((s) => s._id === selectedSubmissionId) || null;

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          ReviewDesk <span>AI</span>
        </div>
        <small>TA REVIEW DASHBOARD</small>
        <nav>
          {[
            ["Review", "Review Dashboard"],
            ["Setup", "Rubrics & Submissions"]
          ].map(([key, label]) => (
            <button
              key={key}
              className={page === key ? "active" : ""}
              onClick={() => setPage(key)}
            >
              {label}
            </button>
          ))}
        </nav>
        <footer>Week 2 · Human Approval Workflow</footer>
      </aside>
      <main>
        {error && (
          <div role="alert" className="error">
            {error}
          </div>
        )}
        {loading && <p role="status">Loading dashboard...</p>}
        {page === "Review" && (
          <ReviewDashboard
            submissions={submissions}
            selectedSubmission={selectedSubmission}
            selectedSubmissionId={selectedSubmissionId}
            onSelectSubmission={setSelectedSubmissionId}
            reviews={reviews}
            onRefresh={async () => {
              await loadAll();
              if (selectedSubmissionId) {
                await loadReviews(selectedSubmissionId);
              }
            }}
            setError={setError}
          />
        )}
        {page === "Setup" && (
          <SetupPage
            rubrics={rubrics}
            submissions={submissions}
            onCreatedRubric={loadAll}
            onCreatedSubmission={async (created) => {
              await loadAll();
              setSelectedSubmissionId(created._id);
              setPage("Review");
            }}
            setError={setError}
          />
        )}
      </main>
    </div>
  );
}
