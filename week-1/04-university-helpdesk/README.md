# Assignment 04 — AI University Helpdesk Agent

Express backend using LangChain `createAgent()`, a custom Zod-validated tool (`get_university_information`), and `@langchain/google` (`ChatGoogle`) to answer student questions strictly from internal university policy records.

## Setup

```bash
npm install
cp .env.example .env
# Set GEMINI_API_KEY and optional GEMINI_MODEL in .env
npm start
```

Server runs on `http://localhost:3004` by default.

## Tests

```bash
npm test
```

## API Endpoint

### `POST /helpdesk/chat`

Request body:

```json
{
  "prompt": "What happens if my attendance is 70%?"
}
```

Response (`200 OK`):

```json
{
  "response": "..."
}
```

## Sample Test Requests

1. Library hours:
```bash
curl -X POST http://localhost:3004/helpdesk/chat -H "Content-Type: application/json" -d '{"prompt":"Can I enter the library at 9 PM?"}'
```
2. Fee payment deadline:
```bash
curl -X POST http://localhost:3004/helpdesk/chat -H "Content-Type: application/json" -d '{"prompt":"When must I pay fees?"}'
```
3. Attendance threshold:
```bash
curl -X POST http://localhost:3004/helpdesk/chat -H "Content-Type: application/json" -d '{"prompt":"Is 70% attendance enough?"}'
```
4. Multiple topics in one query:
```bash
curl -X POST http://localhost:3004/helpdesk/chat -H "Content-Type: application/json" -d '{"prompt":"When are exams and fees due?"}'
```
5. Unavailable topic:
```bash
curl -X POST http://localhost:3004/helpdesk/chat -H "Content-Type: application/json" -d '{"prompt":"What is the hostel Wi-Fi password?"}'
```
6. Scholarship eligibility vs guarantee:
```bash
curl -X POST http://localhost:3004/helpdesk/chat -H "Content-Type: application/json" -d '{"prompt":"Am I guaranteed a scholarship with 9.2 CGPA?"}'
```
