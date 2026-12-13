import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../app.js";
import { createMemoryStore } from "../services/memory.service.js";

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

test("multi-chat backend routes isolate UUID conversations and preserve history on 502", async () => {
  const memoryStore = createMemoryStore();
  let shouldFail = false;

  const mockLlm = {
    async invoke(messages) {
      if (shouldFail) throw new Error("Upstream unavailable");
      const historyCount = messages.length - 2;
      return { text: `Reply (${historyCount} prior messages): ${messages.at(-1).content}` };
    }
  };

  const { baseUrl, close } = await startServer({ getLlmFn: () => mockLlm, memoryStore });
  const idA = "11111111-1111-4111-8111-111111111111";
  const idB = "22222222-2222-4222-8222-222222222222";

  try {
    const r1 = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: idA, prompt: "First in A" })
    });
    assert.equal(r1.status, 200);
    assert.match((await r1.json()).response, /0 prior messages/);

    const r2 = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: idA, prompt: "Second in A" })
    });
    assert.equal(r2.status, 200);
    assert.match((await r2.json()).response, /2 prior messages/);

    const r3 = await fetch(`${baseUrl}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: idB, prompt: "First in B" })
    });
    assert.equal(r3.status, 200);
    assert.match((await r3.json()).response, /0 prior messages/);

    shouldFail = true;
    const failRes = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: idA, prompt: "Fails" })
    });
    assert.equal(failRes.status, 502);
    assert.equal(memoryStore.getHistory(idA).length, 4);
  } finally {
    await close();
  }
});
