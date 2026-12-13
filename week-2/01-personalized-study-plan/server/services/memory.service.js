const conversations = new Map();

export function getHistory(conversationId) {
  if (!conversationId) return [];
  const history = conversations.get(conversationId) ?? [];
  return [...history];
}

export function addMessage(conversationId, role, content) {
  if (!conversationId) return;
  if (!conversations.has(conversationId)) {
    conversations.set(conversationId, []);
  }
  conversations.get(conversationId).push({ role, content });
}
