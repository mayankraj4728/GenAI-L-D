import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { createMemoryStore } from "../src/services/memoryService.js";
import {
  assembleConversationMessages,
  isValidConversationId,
  validateTutorChatRequest
} from "../src/services/tutorService.js";

async function startServer(deps) {
  const app = createApp(deps);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => server.close(resolve))
  };
}

test("memoryService isolates conversations, clones history, and deletes cleanly", () => {
  const store = createMemoryStore();
  assert.deepEqual(store.getHistory("chat-a"), []);

  store.appendTurn("chat-a", "My language is JavaScript", "Noted, JavaScript.");
  store.appendTurn("chat-b", "My language is Python", "Noted, Python.");

  const historyA = store.getHistory("chat-a");
  assert.equal(historyA.length, 2);
  assert.equal(historyA[0].content, "My language is JavaScript");

  historyA.push({ role: "user", content: "Tampered" });
  assert.equal(store.getHistory("chat-a").length, 2);

  store.deleteConversation("chat-a");
  assert.deepEqual(store.getHistory("chat-a"), []);
  assert.equal(store.getHistory("chat-b").length, 2);
});

test("validation and message assembly place system, history, and current prompt in order", () => {
  assert.equal(isValidConversationId("chat_1-A"), true);
  assert.equal(isValidConversationId("bad id!"), false);
  assert.equal(validateTutorChatRequest({ conversationId: "chat-1", prompt: "  " }).valid, false);

  const assembled = assembleConversationMessages(
    [
      { role: "user", content: "Hi" },
      { role: "assistant", content: "Hello" }
    ],
    "Explain closures"
  );
  assert.equal(assembled.length, 4);
  assert.equal(assembled[0].role, "system");
  assert.equal(assembled[1].content, "Hi");
  assert.equal(assembled[2].content, "Hello");
  assert.equal(assembled[3].content, "Explain closures");
});

test("POST /api/tutor/chat isolates Chat A and Chat B, preserves history on 502, and DELETE clears one chat", async () => {
  const memoryStore = createMemoryStore();
  let failNext = false;
  const capturedInputs = [];

  const mockLlm = {
    async invoke(messages) {
      capturedInputs.push(messages);
      if (failNext) {
        throw new Error("Provider timeout");
      }
      const lastUser = messages.at(-1).content;
      const priorText = messages
        .slice(1, -1)
        .map((m) => m.content)
        .join(" | ");
      if (lastUser.includes("Which language")) {
        if (priorText.includes("JavaScript")) return { text: "Your preferred language is JavaScript." };
        if (priorText.includes("Python")) return { text: "Your preferred language is Python." };
        return { text: "I do not know your preferred language yet." };
      }
      return { text: `Tutor reply to: ${lastUser}` };
    }
  };

  const { baseUrl, close } = await startServer({
    getLlmFn: () => mockLlm,
    memoryStore
  });

  try {
    const badRes = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "bad id", prompt: "Hi" })
    });
    assert.equal(badRes.status, 400);

    await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "chat-a", prompt: "My preferred language is JavaScript." })
    });

    await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "chat-b", prompt: "My preferred language is Python." })
    });

    const recallA = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "chat-a", prompt: "Which language did I choose?" })
    });
    assert.equal(recallA.status, 200);
    assert.match((await recallA.json()).response, /JavaScript/);

    const recallB = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "chat-b", prompt: "Which language did I choose?" })
    });
    assert.equal(recallB.status, 200);
    assert.match((await recallB.json()).response, /Python/);

    failNext = true;
    const errRes = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "chat-a", prompt: "Should not persist" })
    });
    assert.equal(errRes.status, 502);
    assert.equal(memoryStore.getHistory("chat-a").length, 4);
    failNext = false;

    const delRes = await fetch(`${baseUrl}/api/tutor/conversations/chat-a`, { method: "DELETE" });
    assert.equal(delRes.status, 204);
    assert.equal(memoryStore.getHistory("chat-a").length, 0);
    assert.equal(memoryStore.getHistory("chat-b").length, 4);

    const afterClearA = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "chat-a", prompt: "Which language did I choose?" })
    });
    assert.match((await afterClearA.json()).response, /do not know/);
  } finally {
    await close();
  }
});
