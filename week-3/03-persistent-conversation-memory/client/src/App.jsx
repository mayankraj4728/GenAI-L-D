import React, { useEffect, useState } from "react";
import { api } from "./services/api.js";

export default function App() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(() => crypto.randomUUID());
  const [messagesById, setMessagesById] = useState({});
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [error, setError] = useState("");

  async function refreshConversations() {
    const list = await api("/conversations");
    setConversations(list);
    return list;
  }

  async function openConversation(id) {
    setActiveId(id);
    setError("");
    if (messagesById[id]) return;
    try {
      const data = await api(`/conversations/${id}/messages`);
      setMessagesById((prev) => ({ ...prev, [id]: data.messages }));
    } catch (err) {
      if (!err.message.includes("404")) {
        setError(err.message);
      }
    }
  }

  useEffect(() => {
    setLoadingList(true);
    refreshConversations()
      .then((list) => {
        if (list.length > 0) {
          return openConversation(list[0].id);
        }
        return null;
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingList(false));
  }, []);

  function handleNewChat() {
    if (busy) return;
    const newId = crypto.randomUUID();
    setActiveId(newId);
    setMessagesById((prev) => ({ ...prev, [newId]: [] }));
    setPrompt("");
    setError("");
  }

  async function handleSend(e) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || busy) return;

    const originatingId = activeId;
    setPrompt("");
    setBusy(true);
    setError("");

    const priorMessages = messagesById[originatingId] || [];
    setMessagesById((prev) => ({
      ...prev,
      [originatingId]: [...priorMessages, { role: "user", content: text }]
    }));

    try {
      const data = await api("/ai/chat", "POST", {
        conversationId: originatingId,
        prompt: text
      });

      setMessagesById((prev) => ({
        ...prev,
        [originatingId]: [
          ...(prev[originatingId] || []),
          { role: "assistant", content: data.response }
        ]
      }));
      await refreshConversations();
    } catch (err) {
      setMessagesById((prev) => ({
        ...prev,
        [originatingId]: priorMessages
      }));
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const activeMeta = conversations.find((c) => c.id === activeId);
  const activeMessages = messagesById[activeId] || [];

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          PersistentChat <span>AI</span>
        </div>
        <small>MONGODB PERSISTENT HISTORY</small>
        <button type="button" onClick={handleNewChat} disabled={busy}>
          + New Chat
        </button>

        <div className="chat-list">
          {loadingList && <small>Loading saved chats...</small>}
          {conversations.map((c) => (
            <button
              key={c.id}
              type="button"
              disabled={busy}
              className={c.id === activeId ? "chat-btn active" : "chat-btn"}
              onClick={() => openConversation(c.id)}
              title={c.title}
            >
              {c.title}
            </button>
          ))}
        </div>

        <footer>Week 3 · MongoDB + Mongoose</footer>
      </aside>

      <main>
        <div>
          <h1>{activeMeta?.title || "New conversation"}</h1>
          <p className="meta">
            Conversation ID: {activeId} · Persisted in MongoDB across server restarts
          </p>
        </div>

        <section className="panel">
          <div className="messages">
            {activeMessages.length ? (
              activeMessages.map((m, idx) => (
                <div
                  key={idx}
                  className={m.role === "user" ? "bubble user" : "bubble"}
                >
                  <strong>{m.role === "user" ? "You" : "Assistant"}</strong>
                  <p>{m.content}</p>
                </div>
              ))
            ) : (
              <p>Send a message to create and persist this conversation in MongoDB.</p>
            )}
          </div>
        </section>

        {error && (
          <div role="alert" className="error">
            {error}
          </div>
        )}

        <section className="panel">
          <form onSubmit={handleSend}>
            <label>
              <strong>Your message</strong>
              <textarea
                required
                disabled={busy}
                placeholder="Ask a programming question..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
            </label>
            <button disabled={busy || !prompt.trim()}>
              {busy ? "Generating & saving..." : "Send"}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
