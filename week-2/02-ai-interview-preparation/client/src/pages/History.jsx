import React from "react";

export default function History({
  profiles,
  selectedProfile,
  selectedProfileId,
  onSelectProfile,
  practiceSets,
  reviews
}) {
  return (
    <>
      <h1>Feedback history</h1>
      <section className="panel">
        <label>
          Profile
          <select value={selectedProfileId} onChange={(e) => onSelectProfile(e.target.value)}>
            <option value="">Select profile</option>
            {profiles.map((p) => (
              <option key={p._id} value={p._id}>
                {p.role} ({p.experienceLevel})
              </option>
            ))}
          </select>
        </label>
        {selectedProfile && (
          <p>
            Showing saved reviews and question sets for <strong>{selectedProfile.role}</strong>.
          </p>
        )}
      </section>

      <h2>Saved Answer Reviews ({reviews.length})</h2>
      <div className="cards">
        {reviews.map((r) => (
          <article key={r._id}>
            <span className="tag">{r.rubricType}</span>
            <small>{new Date(r.createdAt).toLocaleString()}</small>
            <h2>{r.question}</h2>
            <p>
              <strong>Your answer:</strong>
            </p>
            <p className="notes">{r.answer}</p>
            <p>
              <strong>Feedback:</strong>
            </p>
            <p className="notes">{r.feedback}</p>
          </article>
        ))}
      </div>
      {!reviews.length && <p>No saved answer reviews for this profile yet.</p>}

      <h2>Saved Question Sets ({practiceSets.length})</h2>
      <div className="cards">
        {practiceSets.map((s) => (
          <article key={s._id}>
            <span className="tag">
              {s.questionCount} questions · {s.rubricType}
            </span>
            <small>{new Date(s.createdAt).toLocaleString()}</small>
            <p className="notes">{s.questionsText}</p>
          </article>
        ))}
      </div>
    </>
  );
}
