# Assignment 01 — Memory-Enabled Coding Tutor

Express + LangChain backend demonstrating Map-keyed conversation memory (`conversationId` isolation), chronological context assembly, failure-safe persistence, and conversation clearing.

## Setup

```bash
npm install
cp .env.example .env
# Add GEMINI_API_KEY in .env
npm start
```

Server runs on `http://localhost:5004` by default.

## Tests

```bash
npm test
```

## API Contracts

- `POST /api/tutor/chat`
  - Request: `{ "conversationId": "chat-1", "prompt": "I am a beginner learning closures. Explain with a small example." }`
  - `200 OK`: `{ "conversationId": "chat-1", "response": "..." }`
  - `400 Bad Request`: invalid `conversationId` or blank `prompt`
  - `502 Bad Gateway`: Gemini failure or empty response (history remains unchanged)
- `DELETE /api/tutor/conversations/:id`
  - `204 No Content`: clears only the specified conversation in RAM

## Limitations

- `conversationId` partitions sessions in a single-user classroom workspace; it is not authentication or authorization.
- History is stored in a Node.js `Map` in RAM, so all conversations disappear when the server restarts.
- History arrays grow unbounded across long sessions without windowing or summarization.

## Sample Test Requests

1. Chat A turn 1:
```bash
curl -X POST http://localhost:5004/api/tutor/chat -H "Content-Type: application/json" -d '{"conversationId":"chat-a","prompt":"My preferred language is JavaScript. Explain closures with a small example."}'
```
2. Chat B turn 1 (isolated):
```bash
curl -X POST http://localhost:5004/api/tutor/chat -H "Content-Type: application/json" -d '{"conversationId":"chat-b","prompt":"My preferred language is Python."}'
```
3. Chat A follow-up:
```bash
curl -X POST http://localhost:5004/api/tutor/chat -H "Content-Type: application/json" -d '{"conversationId":"chat-a","prompt":"Simplify the previous example for a beginner."}'
```
4. Chat B recall check (should recall Python, not JavaScript):
```bash
curl -X POST http://localhost:5004/api/tutor/chat -H "Content-Type: application/json" -d '{"conversationId":"chat-b","prompt":"Which programming language did I say I prefer?"}'
```
5. Clear Chat A without affecting Chat B:
```bash
curl -X DELETE http://localhost:5004/api/tutor/conversations/chat-a
```
6. Invalid ID (expects `400`):
```bash
curl -X POST http://localhost:5004/api/tutor/chat -H "Content-Type: application/json" -d '{"conversationId":"bad id!","prompt":"Hello"}'
```
