# Assignment 03 — Persistent AI Conversation History

MERN application upgrading conversation memory from in-memory `Map` storage to MongoDB (`Conversation` and `Message` Mongoose models with compound index `{ conversationId: 1, createdAt: 1, _id: 1 }`), paired with history retrieval endpoints and a React chat UI that reopens saved conversations after refresh or server restart.

## Setup

### Backend
```bash
cd server
npm install
cp .env.example .env
# Set MONGO_URI and GEMINI_API_KEY in .env
npm run seed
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

## API Contracts

- `POST /api/ai/chat` (and `POST /api/tutor/chat`)
  - Request: `{ "conversationId": "<id>", "prompt": "..." }`
  - `200 OK`: `{ "conversationId": "<id>", "response": "..." }`
  - Reads chronological history via `.find({ conversationId }).sort({ createdAt: 1, _id: 1 }).lean()`, invokes Gemini, upserts `Conversation` with insert-only `title`, and saves both `Message` records.
- `GET /api/conversations`
  - `200 OK`: `[{ "id": "...", "title": "...", "updatedAt": "..." }]` sorted most recently updated first (no LLM call).
- `GET /api/conversations/:id/messages`
  - `200 OK`: `{ "conversationId": "...", "messages": [{ "role": "user", "content": "..." }] }` in chronological order; `404` for unknown conversation (no LLM call).

## Limitations

- `conversationId` partitions local classroom conversations and does not provide authentication or ownership checks.
- Upsert + two `Message.create` writes are awaited sequentially rather than wrapped in a multi-document MongoDB transaction.
- Unbounded history is loaded for a conversation without sliding-window truncation or summarization.
