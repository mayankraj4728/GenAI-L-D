import React, { useEffect, useState } from "react";
import { api } from "./services/api.js";
import Profiles from "./pages/Profiles.jsx";
import Practice from "./pages/Practice.jsx";
import History from "./pages/History.jsx";

export default function App() {
  const [page, setPage] = useState("Profiles");
  const [profiles, setProfiles] = useState([]);
  const [selectedProfileId, setSelectedProfileId] = useState("");
  const [practiceSets, setPracticeSets] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadProfiles() {
    const list = await api("/profiles");
    setProfiles(list);
    if (list.length > 0 && !list.some((p) => p._id === selectedProfileId)) {
      setSelectedProfileId(list[0]._id);
    }
  }

  async function loadProfileData(profileId) {
    if (!profileId) {
      setPracticeSets([]);
      setReviews([]);
      return;
    }
    const [sets, revList] = await Promise.all([
      api(`/profiles/${profileId}/practice-sets`),
      api(`/profiles/${profileId}/reviews`)
    ]);
    setPracticeSets(sets);
    setReviews(revList);
  }

  useEffect(() => {
    setLoading(true);
    loadProfiles()
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedProfileId) return;
    loadProfileData(selectedProfileId).catch((e) => setError(e.message));
  }, [selectedProfileId]);

  const selectedProfile = profiles.find((p) => p._id === selectedProfileId) || null;

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          InterviewPrep <span>AI</span>
        </div>
        <small>PLACEMENT WORKSPACE</small>
        <nav>
          {["Profiles", "Practice", "History"].map((tab) => (
            <button
              key={tab}
              className={page === tab ? "active" : ""}
              onClick={() => setPage(tab)}
            >
              {tab}
            </button>
          ))}
        </nav>
        <footer>Week 2 · Stateless AI + Persistence</footer>
      </aside>
      <main>
        {error && (
          <div role="alert" className="error">
            {error}
          </div>
        )}
        {loading && <p role="status">Loading workspace...</p>}
        {page === "Profiles" && (
          <Profiles
            profiles={profiles}
            selectedProfileId={selectedProfileId}
            onSelectProfile={(id) => {
              setSelectedProfileId(id);
              setPage("Practice");
            }}
            onCreated={async (created) => {
              await loadProfiles();
              setSelectedProfileId(created._id);
              setPage("Practice");
            }}
            setError={setError}
          />
        )}
        {page === "Practice" && (
          <Practice
            profiles={profiles}
            selectedProfile={selectedProfile}
            selectedProfileId={selectedProfileId}
            onSelectProfile={setSelectedProfileId}
            practiceSets={practiceSets}
            onUpdated={() => loadProfileData(selectedProfileId)}
            setError={setError}
          />
        )}
        {page === "History" && (
          <History
            profiles={profiles}
            selectedProfile={selectedProfile}
            selectedProfileId={selectedProfileId}
            onSelectProfile={setSelectedProfileId}
            practiceSets={practiceSets}
            reviews={reviews}
          />
        )}
      </main>
    </div>
  );
}
