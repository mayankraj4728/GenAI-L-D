# Week 3 — Conversation Memory & Persistence Assignments

Three progressive applications implementing conversation memory from scratch (`Map` -> multi-conversation React state -> MongoDB/Mongoose persistence).

## Assignments

| # | Folder | Description | Default Ports (API / Client) |
| --- | --- | --- | --- |
| 01 | [01-memory-enabled-tutor](./01-memory-enabled-tutor/) | Map-keyed coding tutor backend (`POST /api/tutor/chat`, `DELETE /api/tutor/conversations/:id`) | `5004` / — |
| 02 | [02-multi-chat-frontend](./02-multi-chat-frontend/) | Multi-conversation React chat UI with `crypto.randomUUID()`, chat switching, and Map backend | `5005` / `5176` |
| 03 | [03-persistent-conversation-memory](./03-persistent-conversation-memory/) | MERN persistent conversation & message storage (`Conversation`, `Message`) with history retrieval API | `5006` / `5177` |

## Architecture & Limitations

- **Explicit context assembly**: Every model invocation explicitly prepends the system prompt and matching historical `{ role, content }` turns before the current user prompt (included once).
- **ID partitioning vs authorization**: `conversationId` (`1–100` chars: letters, digits, `-`, `_`) isolates transcripts per session in this single-user classroom workspace; it is **not** user authentication or authorization.
- **RAM vs MongoDB**: Assignments 01 and 02 store history in an in-memory `Map` (lost on server restart). Assignment 03 persists `Conversation` and `Message` documents in MongoDB, though concurrent turns on the same `conversationId` are not locked and long conversations grow unbounded without a sliding window or summary.
