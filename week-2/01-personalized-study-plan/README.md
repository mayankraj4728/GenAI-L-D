# Assignment 01 — Personalized AI Study Plan Generator

StudyPilot MERN extension separating AI plan preview (`POST /api/plans/preview`) from student-approved persistence (`POST /api/plans/confirm`), with deterministic UTC day/budget calculations, stale-goal version detection (`409`), and duplicate preview confirmation protection.

## Setup

### Backend
```bash
cd server
npm install
cp .env.example .env
# Set MONGO_URI and GEMINI_API_KEY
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

- `POST /api/plans/preview`
  - Request: `{ "goalId": "<MongoDB StudyGoal ID>" }`
  - `200 OK`: `{ "goalId", "days", "availableHours", "goalVersion", "previewId", "generatedPlan" }` (no database write)
- `POST /api/plans/confirm`
  - Request: `{ "goalId": "<ID>", "goalVersion": "<ISO timestamp>", "generatedPlan": "...", "previewId": "..." }`
  - `201 Created`: saved `StudyPlan` with `source: "ai"` (no second Gemini call)
  - `409 Conflict`: goal edited after preview or duplicate `previewId` confirmation
- Standard CRUD routes: `/api/goals`, `/api/plans`, `/api/ai/chat`
