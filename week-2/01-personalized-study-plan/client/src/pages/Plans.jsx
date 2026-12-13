import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";

export default function Plans({ goals, plans, run, reload }) {
  const [goalId, setGoal] = useState("");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [tasks, setTasks] = useState("");
  const [editing, setEditing] = useState(null);

  const [preview, setPreview] = useState(null);
  const [previewDraft, setPreviewDraft] = useState("");
  const [previewBusy, setPreviewBusy] = useState(false);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [aiError, setAiError] = useState("");

  useEffect(() => {
    if (!preview) return;
    const matchedGoal = goals.find((g) => g._id === preview.goalId);
    if (!matchedGoal || matchedGoal.updatedAt !== preview.goalVersion) {
      setPreview(null);
      setPreviewDraft("");
    }
  }, [goals, preview]);

  function reset() {
    setEditing(null);
    setTitle("");
    setNotes("");
    setTasks("");
  }

  function handleGoalChange(nextGoalId) {
    setGoal(nextGoalId);
    setPreview(null);
    setPreviewDraft("");
    setAiError("");
  }

  async function handlePreview() {
    if (!goalId || previewBusy || confirmBusy) return;
    setPreviewBusy(true);
    setAiError("");
    try {
      const data = await api("/plans/preview", "POST", { goalId });
      setPreview(data);
      setPreviewDraft(data.generatedPlan);
    } catch (err) {
      setAiError(err.message);
    } finally {
      setPreviewBusy(false);
    }
  }

  async function handleConfirm() {
    if (!preview || !previewDraft.trim() || confirmBusy || previewBusy) return;
    setConfirmBusy(true);
    setAiError("");
    try {
      await api("/plans/confirm", "POST", {
        goalId: preview.goalId,
        goalVersion: preview.goalVersion,
        previewId: preview.previewId,
        generatedPlan: previewDraft
      });
      setPreview(null);
      setPreviewDraft("");
      await reload();
    } catch (err) {
      setAiError(err.message);
    } finally {
      setConfirmBusy(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    const lines = tasks
      .split("\n")
      .map((t) => t.trim())
      .filter(Boolean);
    const prior = plans.find((p) => p._id === editing);
    const body = {
      title,
      generatedPlan: notes,
      tasks: lines.map((line) => {
        const old = prior?.tasks.find((t) => t.title === line);
        return old || { title: line };
      })
    };
    if (!editing) body.goalId = goalId;
    if (await run(editing ? "/plans/" + editing : "/plans", editing ? "PATCH" : "POST", body)) {
      reset();
    }
  }

  return (
    <>
      <h1>Study plans</h1>

      <section className="panel">
        <h2>AI Study Plan Preview & Confirmation</h2>
        <p>Select a goal to preview a day-wise plan without saving until you approve it.</p>
        <label>
          Study goal
          <select value={goalId} onChange={(e) => handleGoalChange(e.target.value)}>
            <option value="">Select a goal</option>
            {goals.map((g) => (
              <option key={g._id} value={g._id}>
                {g.subject} ({g.proficiency} · {g.hoursPerDay} h/day · due {g.deadline.slice(0, 10)})
              </option>
            ))}
          </select>
        </label>

        <div className="actions">
          <button
            type="button"
            disabled={!goalId || previewBusy || confirmBusy}
            onClick={handlePreview}
          >
            {previewBusy
              ? "Generating preview..."
              : preview
              ? "Regenerate Preview"
              : "Preview AI Plan"}
          </button>
          {preview && (
            <button
              type="button"
              className="secondary"
              disabled={previewBusy || confirmBusy}
              onClick={() => {
                setPreview(null);
                setPreviewDraft("");
                setAiError("");
              }}
            >
              Discard Preview
            </button>
          )}
        </div>

        {aiError && (
          <p role="alert" className="error">
            {aiError}
          </p>
        )}

        {preview && (
          <div className="panel" style={{ marginTop: "14px" }}>
            <div className="line">
              <strong>Preview Summary (Unsaved Draft)</strong>
              <span>
                {preview.days} inclusive day(s) · {preview.availableHours} total hours
              </span>
            </div>
            <label>
              Review or edit draft before saving
              <textarea
                rows={10}
                value={previewDraft}
                onChange={(e) => setPreviewDraft(e.target.value)}
              />
            </label>
            <div className="actions">
              <button
                type="button"
                disabled={confirmBusy || previewBusy || !previewDraft.trim()}
                onClick={handleConfirm}
              >
                {confirmBusy ? "Saving plan..." : "Confirm & Save Plan"}
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>{editing ? "Edit saved plan" : "Create a manual plan"}</h2>
        <form onSubmit={submit}>
          <label>
            Study goal
            <select
              required
              disabled={!!editing}
              value={goalId}
              onChange={(e) => handleGoalChange(e.target.value)}
            >
              <option value="">Select a goal</option>
              {goals.map((g) => (
                <option key={g._id} value={g._id}>
                  {g.subject}
                </option>
              ))}
            </select>
          </label>
          <label>
            Plan title
            <input required value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label>
            Study notes
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
          <label>
            Tasks (one per line)
            <textarea value={tasks} onChange={(e) => setTasks(e.target.value)} />
          </label>
          <div className="actions">
            <button>{editing ? "Save changes" : "Save manual plan"}</button>
            {editing && (
              <button type="button" className="secondary" onClick={reset}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <div className="cards">
        {plans.map((p) => {
          const total = p.tasks.length;
          const done = p.tasks.filter((t) => t.completed).length;
          return (
            <article key={p._id}>
              <span className="tag">
                {p.goalId?.subject || "Study plan"} · {p.source}
              </span>
              <h2>{p.title}</h2>
              <p className="notes">{p.generatedPlan}</p>
              <progress max={total || 1} value={done} />
              <small>
                {done} / {total} tasks completed
              </small>
              {p.tasks.map((t) => (
                <label className="task" key={t._id}>
                  <input
                    type="checkbox"
                    checked={t.completed}
                    onChange={() =>
                      run("/plans/" + p._id, "PATCH", {
                        tasks: p.tasks.map((x) =>
                          x._id === t._id ? { ...x, completed: !x.completed } : x
                        )
                      })
                    }
                  />
                  <span>{t.title}</span>
                </label>
              ))}
              <div className="actions">
                <button
                  className="secondary"
                  onClick={() => {
                    setEditing(p._id);
                    setGoal(p.goalId?._id || "");
                    setTitle(p.title);
                    setNotes(p.generatedPlan);
                    setTasks(p.tasks.map((t) => t.title).join("\n"));
                  }}
                >
                  Edit
                </button>
                <button
                  className="danger"
                  onClick={() => {
                    if (confirm("Delete this plan?")) run("/plans/" + p._id, "DELETE");
                  }}
                >
                  Delete
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {!plans.length && <p>No saved plans yet.</p>}
    </>
  );
}
