import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

const CONVERSATION_ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;

export function isValidConversationId(id) {
  return typeof id === "string" && CONVERSATION_ID_PATTERN.test(id);
}

export function validateChatRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const { conversationId, prompt } = body;
  if (!isValidConversationId(conversationId)) {
    return {
      valid: false,
      error: "conversationId must be 1-100 characters using letters, digits, hyphens, or underscores."
    };
  }

  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 10000) {
    return { valid: false, error: "prompt must be a non-empty string up to 10000 characters." };
  }

  return {
    valid: true,
    data: {
      conversationId,
      prompt: prompt.trim()
    }
  };
}

export function extractModelText(result) {
  if (!result) return "";
  if (typeof result.text === "string" && result.text.trim()) {
    return result.text.trim();
  }
  if (typeof result.content === "string") {
    return result.content.trim();
  }
  if (Array.isArray(result.content)) {
    return result.content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && typeof part.text === "string") {
          return part.text;
        }
        return "";
      })
      .join("")
      .trim();
  }
  return "";
}

export function createConversationRepository({
  ConversationModel = Conversation,
  MessageModel = Message
} = {}) {
  return {
    async listConversations() {
      const docs = await ConversationModel.find({})
        .sort({ updatedAt: -1, _id: -1 })
        .select({ _id: 1, title: 1, updatedAt: 1 })
        .lean();

      return docs.map((doc) => ({
        id: doc._id,
        title: doc.title,
        updatedAt: doc.updatedAt
      }));
    },

    async conversationExists(conversationId) {
      return Boolean(await ConversationModel.exists({ _id: conversationId }));
    },

    async getMessages(conversationId) {
      const docs = await MessageModel.find({ conversationId })
        .sort({ createdAt: 1, _id: 1 })
        .select({ role: 1, content: 1, _id: 0 })
        .lean();

      return docs.map((m) => ({ role: m.role, content: m.content }));
    },

    async saveTurn(conversationId, userContent, assistantContent) {
      const title = userContent.slice(0, 100);
      await ConversationModel.findOneAndUpdate(
        { _id: conversationId },
        { $setOnInsert: { _id: conversationId, title } },
        { upsert: true, new: true }
      );
      await MessageModel.create({
        conversationId,
        role: "user",
        content: userContent
      });
      await MessageModel.create({
        conversationId,
        role: "assistant",
        content: assistantContent
      });
    }
  };
}
