# Assignment 03 — AI Career Research Assistant

Express backend using LangChain `createAgent()`, `@langchain/tavily` (`TavilySearch`), and `@langchain/google` (`ChatGoogle`) to research current role requirements, compare against a candidate's skills and location, and produce a practical learning roadmap with real retrieved source URLs.

## Setup

```bash
npm install
cp .env.example .env
# Set GEMINI_API_KEY, TAVILY_API_KEY, and optional GEMINI_MODEL in .env
npm start
```

Server runs on `http://localhost:3003` by default.

## Tests

```bash
npm test
```

## API Endpoint

### `POST /career/analyze`

Request body:

```json
{
  "targetRole": "Backend Developer",
  "currentSkills": ["JavaScript", "Node.js", "Express", "MongoDB"],
  "experienceLevel": "Fresher",
  "location": "India",
  "weeksAvailable": 4
}
```

- `currentSkills` must be an array of non-empty strings (an empty array `[]` is allowed for beginners).
- `weeksAvailable` is optional (bonus integer between `1` and `52`, default `4`).

Response (`200 OK`):

```json
{
  "response": "..."
}
```

## Sample Test Requests

1. Backend Developer (Node.js stack, India):
```bash
curl -X POST http://localhost:3003/career/analyze -H "Content-Type: application/json" -d '{"targetRole":"Backend Developer","currentSkills":["JavaScript","Node.js","Express","MongoDB"],"experienceLevel":"Fresher","location":"India"}'
```
2. Frontend Developer (React skills, Germany):
```bash
curl -X POST http://localhost:3003/career/analyze -H "Content-Type: application/json" -d '{"targetRole":"Frontend Developer","currentSkills":["HTML","CSS","JavaScript","React"],"experienceLevel":"Junior","location":"Germany"}'
```
3. AI Engineer (no prior AI skills — empty array):
```bash
curl -X POST http://localhost:3003/career/analyze -H "Content-Type: application/json" -d '{"targetRole":"AI Engineer","currentSkills":[],"experienceLevel":"Fresher","location":"United States"}'
```
4. Full Stack Developer with custom `weeksAvailable: 6` (bonus):
```bash
curl -X POST http://localhost:3003/career/analyze -H "Content-Type: application/json" -d '{"targetRole":"Full Stack Developer","currentSkills":["TypeScript","React","PostgreSQL"],"experienceLevel":"Junior","location":"Singapore","weeksAvailable":6}'
```
5. Data Analyst in UK:
```bash
curl -X POST http://localhost:3003/career/analyze -H "Content-Type: application/json" -d '{"targetRole":"Data Analyst","currentSkills":["Excel","SQL"],"experienceLevel":"Fresher","location":"United Kingdom"}'
```
6. Missing `targetRole` (expects `400`):
```bash
curl -X POST http://localhost:3003/career/analyze -H "Content-Type: application/json" -d '{"currentSkills":["JavaScript"],"experienceLevel":"Fresher","location":"India"}'
```
