# Assignment 02 — Multi-Conversation AI Chat UI

React multi-conversation chat interface backed by the Map-keyed Express + LangChain tutor API. Each conversation receives a stable `crypto.randomUUID()` identifier, maintains its own local transcript, and disables sending/switching while a request is in flight while routing replies to the captured originating conversation ID.

## Setup

### Backend
```bash
cd server
npm install
cp .env.example .env
# Add GEMINI_API_KEY in .env
npm start
```

### Frontend
```bash
cd client
npm install
npm run dev
```

### Tests
```bash
cd server
npm test
```

## Notes

- UI chat state lives in React memory (resets on page refresh) and server conversation history lives in a `Map` in RAM (resets on server restart).
- Deleting locally removes the chat from React state; "Delete Chat & Clear Server RAM" also calls `DELETE /api/tutor/conversations/:id`.
