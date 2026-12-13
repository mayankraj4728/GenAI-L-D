import React, { useState } from "react";
import { api } from "../services/api.js";

export default function SetupPage({
  rubrics,
  submissions,
  onCreatedRubric,
  onCreatedSubmission,
  setError
}) {
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [criteriaLines, setCriteriaLines] = useState(
    "Functionality: Meets API contract\nValidation: Rejects invalid input with 400\nError Handling: Returns clean error JSON"
  );
  const [rubricId, setRubricId] = useState("");
  const [projectName, setProjectName] = useState("");
  const [summary, setSummary] = useState("");
  const [codeExcerpt, setCodeExcerpt] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleCreateRubric(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const criteria = criteriaLines
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const idx = line.indexOf(":");
          if (idx === -1) {
            return { name: line, description: line };
          }
          return {
            name: line.slice(0, idx).trim(),
            description: line.slice(idx + 1).trim()
          };
        });
      const created = await api("/rubrics", "POST", {
        title,
        assignmentInstructions: instructions,
        criteria
      });
      setTitle("");
      setInstructions("");
      setRubricId(created._id);
      await onCreatedRubric();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateSubmission(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const chosenRubricId = rubricId || (rubrics[0] ? rubrics[0]._id : "");
      const created = await api("/submissions", "POST", {
        rubricId: chosenRubricId,
        projectName,
        summary,
        codeExcerpt
      });
      setProjectName("");
      setSummary("");
      setCodeExcerpt("");
      await onCreatedSubmission(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Rubrics & Submissions</h1>

      <section className="panel">
        <h2>Create rubric</h2>
        <form onSubmit={handleCreateRubric}>
          <label>
            Rubric title
            <input
              required
              placeholder="e.g. Week 2 REST API Rubric"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            Assignment instructions
            <textarea
              required
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
          </label>
          <label>
            Criteria (one per line: Name: Description)
            <textarea
              required
              value={criteriaLines}
              onChange={(e) => setCriteriaLines(e.target.value)}
            />
          </label>
          <div className="actions">
            <button disabled={busy}>Save Rubric</button>
          </div>
        </form>
      </section>

      <section className="panel">
        <h2>Add synthetic submission</h2>
        <form onSubmit={handleCreateSubmission}>
          <div className="formgrid">
            <label>
              Rubric
              <select
                required
                value={rubricId || (rubrics[0] ? rubrics[0]._id : "")}
                onChange={(e) => setRubricId(e.target.value)}
              >
                {!rubrics.length && <option value="">Create a rubric first</option>}
                {rubrics.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Project name
              <input
                required
                placeholder="e.g. Synthetic Task API"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
              />
            </label>
          </div>
          <label>
            Submission summary
            <textarea
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </label>
          <label>
            Code excerpt (optional)
            <textarea
              value={codeExcerpt}
              onChange={(e) => setCodeExcerpt(e.target.value)}
            />
          </label>
          <div className="actions">
            <button disabled={busy || !rubrics.length}>Save Submission</button>
          </div>
        </form>
      </section>

      <section className="panel">
        <h2>Saved submissions ({submissions.length})</h2>
        <div className="cards">
          {submissions.map((s) => (
            <article key={s._id}>
              <span className={s.status === "reviewed" ? "tag approved" : "tag"}>
                {s.status}
              </span>
              <h2>{s.projectName}</h2>
              <p>{s.summary}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
