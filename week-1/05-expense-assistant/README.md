# Assignment 05 — AI Smart Expense Assistant

Express backend using LangChain `createAgent()`, four deterministic custom expense tools (plus a backend-authorized `add_expense` bonus tool), Zod validation, and `@langchain/google` (`ChatGoogle`).

## Setup

```bash
npm install
cp .env.example .env
# Set GEMINI_API_KEY and optional GEMINI_MODEL in .env
npm start
```

Server runs on `http://localhost:3005` by default.

## Tests

```bash
npm test
```

## API Endpoint

### `POST /expenses/chat`

Request body:

```json
{
  "prompt": "Where am I spending the most money and how much budget is left?"
}
```

Optional field for bonus `add_expense`: `"authorizeExpenseWrite": true` (default `false`; in-memory writes reset on server restart).

Response (`200 OK`):

```json
{
  "response": "..."
}
```

## Sample Test Requests

1. Total spending:
```bash
curl -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" -d '{"prompt":"How much have I spent?"}'
```
2. Category lookup (`food`):
```bash
curl -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" -d '{"prompt":"How much did I spend on food?"}'
```
3. Highest category & remaining budget:
```bash
curl -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" -d '{"prompt":"Where am I spending the most money and how much budget is left?"}'
```
4. Proposed spend check (`INR 8,000`):
```bash
curl -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" -d '{"prompt":"Can I spend another INR 8,000?"}'
```
5. Unknown category (`rent`):
```bash
curl -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" -d '{"prompt":"How much did I spend on rent?"}'
```
6. Grounded reduction advice:
```bash
curl -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" -d '{"prompt":"How can I reduce my expenses?"}'
```
