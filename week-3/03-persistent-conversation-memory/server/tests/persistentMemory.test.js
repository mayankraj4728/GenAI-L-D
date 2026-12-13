import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createApp } from "../app.js";
import { createConversationRepository } from "../services/conversation.service.js";

function createInMemoryMongooseModels() {
  const conversations = new Map();
  const messages = [];
  let tick = 0;

  const ConversationModel = {
    find() {
      return {
        sort: () => ({
          select: () => ({
            lean: async () =>
              [...conversations.values()].sort(
                (a, b) => b.updatedAt - a.updatedAt || b._id.localeCompare(a._id)
              )
          })
        })
      };
    },
    async exists(query) {
      return conversations.has(query._id);
    },
    async findOneAndUpdate(filter, update) {
      const id = filter._id;
      const now = new Date(1700000000000 + tick++ * 1000);
      if (!conversations.has(id)) {
        conversations.set(id, {
          _id: id,
          title: update.$setOnInsert.title,
          createdAt: now,
          updatedAt: now
        });
      } else {
        const existing = conversations.get(id);
        existing.updatedAt = now;
      }
      return conversations.get(id);
    }
  };

  const MessageModel = {
    find(query) {
      return {
        sort: () => ({
          select: () => ({
            lean: async () =>
              messages
                .filter((m) => m.conversationId === query.conversationId)
                .sort((a, b) => a.createdAt - b.createdAt || a.seq - b.seq)
          })
        })
      };
    },
    async create(doc) {
      const now = new Date(1700000000000 + tick++ * 1000);
      const record = {
        _id: new mongoose.Types.ObjectId(),
        seq: tick,
        createdAt: now,
        updatedAt: now,
        ...doc
      };
      messages.push(record);
      return record;
    }
  };

  return { conversations, messages, ConversationModel, MessageModel };
}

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

test("persistent memory upserts title once, preserves chronological order, isolates IDs, and handles 400/404/502/500", async () => {
  const { conversations, messages, ConversationModel, MessageModel } =
    createInMemoryMongooseModels();
  const repository = createConversationRepository({ ConversationModel, MessageModel });

  let failModel = false;
  const mockLlm = {
    async invoke(modelMessages) {
      if (failModel) throw new Error("Provider down");
      const historyOnly = modelMessages.slice(1, -1).map((m) => m.content).join(" ");
      const current = modelMessages.at(-1).content;
      if (current.includes("What did I say first")) {
        return { text: historyOnly ? `You first said: ${historyOnly}` : "No prior history." };
      }
      return { text: `Answer to: ${current}` };
    }
  };

  const { baseUrl, close } = await startServer({ repository, getLlmFn: () => mockLlm });

  try {
    const t1 = await fetch(`${baseUrl}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: "conv-1",
        prompt: "First prompt for conv 1 about closures"
      })
    });
    assert.equal(t1.status, 200);
    assert.equal(conversations.size, 1);
    assert.equal(messages.length, 2);
    assert.equal(conversations.get("conv-1").title, "First prompt for conv 1 about closures");

    const t2 = await fetch(`${baseUrl}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: "conv-1",
        prompt: "What did I say first?"
      })
    });
    assert.equal(t2.status, 200);
    assert.match((await t2.json()).response, /closures/);
    assert.equal(messages.length, 4);
    assert.equal(conversations.get("conv-1").title, "First prompt for conv 1 about closures");

    const tOther = await fetch(`${baseUrl}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: "conv-2",
        prompt: "What did I say first?"
      })
    });
    assert.equal(tOther.status, 200);
    assert.match((await tOther.json()).response, /No prior history/);

    const listRes = await fetch(`${baseUrl}/api/conversations`);
    assert.equal(listRes.status, 200);
    const list = await listRes.json();
    assert.equal(list.length, 2);
    assert.equal(list[0].id, "conv-2");
    assert.equal(list[1].id, "conv-1");

    const msgRes = await fetch(`${baseUrl}/api/conversations/conv-1/messages`);
    assert.equal(msgRes.status, 200);
    const msgBody = await msgRes.json();
    assert.equal(msgBody.conversationId, "conv-1");
    assert.equal(msgBody.messages.length, 4);
    assert.equal(msgBody.messages[0].role, "user");
    assert.equal(msgBody.messages[1].role, "assistant");

    const missingRes = await fetch(`${baseUrl}/api/conversations/unknown-id/messages`);
    assert.equal(missingRes.status, 404);

    const badIdRes = await fetch(`${baseUrl}/api/conversations/bad%20id!/messages`);
    assert.equal(badIdRes.status, 400);

    failModel = true;
    const errRes = await fetch(`${baseUrl}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "conv-1", prompt: "Should fail" })
    });
    assert.equal(errRes.status, 502);
    assert.equal(messages.length, 6);
  } finally {
    await close();
  }

  const brokenDbServer = await startServer({
    repository: {
      async listConversations() {
        throw new Error("Mongo disconnected");
      },
      async getMessages() {
        throw new Error("Mongo disconnected");
      },
      async conversationExists() {
        throw new Error("Mongo disconnected");
      },
      async saveTurn() {
        throw new Error("Mongo disconnected");
      }
    },
    getLlmFn: () => mockLlm
  });

  try {
    const dbErrRes = await fetch(`${brokenDbServer.baseUrl}/api/conversations`);
    assert.equal(dbErrRes.status, 500);
  } finally {
    await brokenDbServer.close();
  }
});
