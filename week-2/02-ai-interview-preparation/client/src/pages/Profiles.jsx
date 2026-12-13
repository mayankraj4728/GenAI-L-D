import React, { useState } from "react";
import { api } from "../services/api.js";

const initialForm = {
  role: "",
  experienceLevel: "Beginner",
  topics: ""
};

export default function Profiles({
  profiles,
  selectedProfileId,
  onSelectProfile,
  onCreated,
  setError
}) {
  const [form, setForm] = useState(initialForm);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const created = await api("/profiles", "POST", {
        role: form.role,
        experienceLevel: form.experienceLevel,
        topics: form.topics
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      });
      setForm(initialForm);
      await onCreated(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Interview profiles</h1>
      <section className="panel">
        <h2>Create preparation profile</h2>
        <form onSubmit={submit}>
          <div className="formgrid">
            <label>
              Target role
              <input
                required
                placeholder="e.g. Frontend Developer"
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              />
            </label>
            <label>
              Experience level
              <select
                value={form.experienceLevel}
                onChange={(e) => setForm((f) => ({ ...f, experienceLevel: e.target.value }))}
              >
                {["Beginner", "Intermediate", "Advanced"].map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Topics (comma separated)
              <input
                required
                placeholder="JavaScript, React, browser APIs"
                value={form.topics}
                onChange={(e) => setForm((f) => ({ ...f, topics: e.target.value }))}
              />
            </label>
          </div>
          <div className="actions">
            <button disabled={busy}>{busy ? "Saving..." : "Create Profile"}</button>
          </div>
        </form>
      </section>

      <div className="cards">
        {profiles.map((p) => (
          <article key={p._id}>
            <span className="tag">{p.experienceLevel}</span>
            {p._id === selectedProfileId && <span className="tag">Selected</span>}
            <h2>{p.role}</h2>
            <p>{p.topics.join(", ")}</p>
            <div className="actions">
              <button
                type="button"
                className="secondary"
                onClick={() => onSelectProfile(p._id)}
              >
                Practice with this profile
              </button>
            </div>
          </article>
        ))}
      </div>
      {!profiles.length && <p>No interview profiles yet.</p>}
    </>
  );
}
