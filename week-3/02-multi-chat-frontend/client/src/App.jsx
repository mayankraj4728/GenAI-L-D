import React, { useState } from "react";
import { api } from "./services/api.js";

function makeNewChat() {
  return {
    id: crypto.randomUUID(),
    title: "New chat",
    messages: []
  };
}

function makeInitialState() {
  const firstChat = makeNewChat();
  return {
    activeId: firstChat.id,
    chats: { [firstChat.id]: firstChat },
    order: [firstChat.id]
  };
}

export default function App() {
  const [state, setState] = useState(() => makeInitialState());
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const activeChat = state.chats[state.activeId];

  function handleNewChat() {
    if (busy) return;
    const chat = makeNewChat();
    setState((prev) => ({
      activeId: chat.id,
      chats: { ...prev.chats, [chat.id]: chat },
      order: [chat.id, ...prev.order]
    }));
    setPrompt("");
    setError("");
  }

  function handleSelectChat(id) {
    if (busy || id === state.activeId) return;
    setState((prev) => ({ ...prev, activeId: id }));
    setError("");
  }

  async function handleDeleteChat(id, alsoClearServer) {
    if (busy) return;
    setError("");

    if (alsoClearServer) {
      try {
        await api(`/tutor/conversations/${id}`, "DELETE");
      } catch (err) {
        setError(err.message);
        return;
      }
    }

    setState((prev) => {
      const nextChats = { ...prev.chats };
      delete nextChats[id];
      const nextOrder = prev.order.filter((cid) => cid !== id);

      if (nextOrder.length === 0) {
        const replacement = makeNewChat();
        return {
          activeId: replacement.id,
          chats: { [replacement.id]: replacement },
          order: [replacement.id]
        };
      }

      const nextActiveId = prev.activeId === id ? nextOrder[0] : prev.activeId;
      return {
        activeId: nextActiveId,
        chats: nextChats,
        order: nextOrder
      };
    });
  }

  async function handleSend(e) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || busy || !activeChat) return;

    const originatingId = activeChat.id;
    setPrompt("");
    setBusy(true);
    setError("");

    setState((prev) => {
      const target = prev.chats[originatingId];
      if (!target) return prev;
      const nextTitle =
        target.messages.length === 0 ? text.slice(0, 48) : target.title;
      return {
        ...prev,
        chats: {
          ...prev.chats,
          [originatingId]: {
            ...target,
            title: nextTitle,
            messages: [...target.messages, { role: "You", text }]
          }
        }
      };
    });

    try {
      const data = await api("/tutor/chat", "POST", {
        conversationId: originatingId,
        prompt: text
      });

      setState((prev) => {
        const target = prev.chats[originatingId];
        if (!target) return prev;
        return {
          ...prev,
          chats: {
            ...prev.chats,
            [originatingId]: {
              ...target,
              messages: [...target.messages, { role: "Assistant", text: data.response }]
            }
          }
        };
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          MultiChat <span>AI</span>
        </div>
        <small>CONVERSATION SESSIONS (IN-MEMORY)</small>
        <button type="button" onClick={handleNewChat} disabled={busy}>
          + New Chat
        </button>

        <div className="chat-list">
          {state.order.map((id) => {
            const chat = state.chats[id];
            if (!chat) return null;
            return (
              <div className="chat-item" key={id}>
                <button
                  type="button"
                  disabled={busy}
                  className={id === state.activeId ? "chat-btn active" : "chat-btn"}
                  onClick={() => handleSelectChat(id)}
                  title={chat.title}
                >
                  {chat.title}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="del-btn"
                  title="Remove local chat"
                  onClick={() => handleDeleteChat(id, false)}
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>

        <footer>Week 3 · RAM Map + React State</footer>
      </aside>

      <main>
        <div>
          <h1>{activeChat?.title || "New chat"}</h1>
          <p className="meta">
            Conversation ID: {activeChat?.id} · Local UI state resets on browser refresh
          </p>
        </div>

        <section className="panel">
          <div className="messages">
            {activeChat?.messages.length ? (
              activeChat.messages.map((m, idx) => (
                <div
                  key={idx}
                  className={m.role === "You" ? "bubble user" : "bubble"}
                >
                  <strong>{m.role}</strong>
                  <p>{m.text}</p>
                </div>
              ))
            ) : (
              <p>Start this conversation by asking a question below.</p>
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
                placeholder="Ask a question..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
            </label>
            <div className="actions">
              <button disabled={busy || !prompt.trim()}>
                {busy ? "Waiting for reply..." : "Send"}
              </button>
              <button
                type="button"
                className="danger"
                disabled={busy}
                onClick={() => handleDeleteChat(activeChat.id, true)}
              >
                Delete Chat & Clear Server RAM
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
