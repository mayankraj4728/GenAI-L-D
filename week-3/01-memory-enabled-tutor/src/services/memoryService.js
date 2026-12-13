export function createMemoryStore() {
  const conversations = new Map();

  return {
    getHistory(conversationId) {
      const existing = conversations.get(conversationId) || [];
      return existing.map((msg) => ({ role: msg.role, content: msg.content }));
    },

    appendTurn(conversationId, userContent, assistantContent) {
      if (!conversations.has(conversationId)) {
        conversations.set(conversationId, []);
      }
      const history = conversations.get(conversationId);
      history.push({ role: "user", content: userContent });
      history.push({ role: "assistant", content: assistantContent });
    },

    deleteConversation(conversationId) {
      return conversations.delete(conversationId);
    },

    hasConversation(conversationId) {
      return conversations.has(conversationId);
    },

    size() {
      return conversations.size;
    }
  };
}
