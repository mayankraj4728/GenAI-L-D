import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutorPrompt.js";
import { getChatModel } from "../services/llm.service.js";
import {
  extractModelText,
  isValidConversationId,
  validateChatRequest
} from "../services/conversation.service.js";

export function createChatController({ repository, getLlmFn = getChatModel }) {
  return {
    async chat(req, res) {
      const validation = validateChatRequest(req.body);
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      const { conversationId, prompt } = validation.data;

      let history;
      try {
        history = await repository.getMessages(conversationId);
      } catch (error) {
        console.error("Database history read failed:", error.message);
        return res.status(500).json({ error: "Failed to load conversation history." });
      }

      const modelMessages = [
        { role: "system", content: TUTOR_SYSTEM_PROMPT },
        ...history,
        { role: "user", content: prompt }
      ];

      let answer;
      try {
        const llm = getLlmFn();
        const result = await llm.invoke(modelMessages);
        answer = extractModelText(result);
        if (!answer) {
          return res.status(502).json({ error: "AI returned an empty response." });
        }
      } catch (error) {
        console.error("AI invocation failed:", error.message);
        return res.status(502).json({ error: "AI service failed." });
      }

      try {
        await repository.saveTurn(conversationId, prompt, answer);
        return res.status(200).json({ conversationId, response: answer });
      } catch (error) {
        console.error("Database turn save failed:", error.message);
        return res.status(500).json({ error: "Failed to persist conversation turn." });
      }
    },

    async listConversations(_req, res) {
      try {
        const conversations = await repository.listConversations();
        return res.status(200).json(conversations);
      } catch (error) {
        console.error("List conversations failed:", error.message);
        return res.status(500).json({ error: "Failed to load conversations." });
      }
    },

    async getConversationMessages(req, res) {
      const { id } = req.params;
      if (!isValidConversationId(id)) {
        return res.status(400).json({
          error: "conversationId must be 1-100 characters using letters, digits, hyphens, or underscores."
        });
      }

      try {
        const exists = await repository.conversationExists(id);
        if (!exists) {
          return res.status(404).json({ error: "Conversation not found." });
        }
        const messages = await repository.getMessages(id);
        return res.status(200).json({ conversationId: id, messages });
      } catch (error) {
        console.error("Get conversation messages failed:", error.message);
        return res.status(500).json({ error: "Failed to fetch conversation messages." });
      }
    }
  };
}
