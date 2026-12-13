# Week 2 — MERN + AI Assignments

Three progressive MERN applications integrating LangChain + Google Gemini with MongoDB/Mongoose persistence and React frontends.

## Assignments

| # | Folder | Description | Default Ports (API / Client) |
| --- | --- | --- | --- |
| 01 | [01-personalized-study-plan](./01-personalized-study-plan/) | StudyPilot extension with AI plan preview, stale-goal version check, and confirm persistence | `5001` / `5173` |
| 02 | [02-ai-interview-preparation](./02-ai-interview-preparation/) | Interview preparation profiles, question set generator, rubric-grounded answer evaluator, and review history | `5002` / `5174` |
| 03 | [03-ai-project-reviewer](./03-ai-project-reviewer/) | Rubric-grounded AI draft project reviews with explicit human approval workflow | `5003` / `5175` |

## Prerequisites

- Node.js 20+
- MongoDB connection URI (`MONGO_URI`)
- Google Gemini API key (`GEMINI_API_KEY`)

## Running Any Assignment

```bash
cd week-2/01-personalized-study-plan/server
npm install
cp .env.example .env
# Add MONGO_URI and GEMINI_API_KEY to .env
npm run seed
npm start
```

In a second terminal:

```bash
cd week-2/01-personalized-study-plan/client
npm install
npm run dev
```

Run automated server unit & HTTP integration tests (no live MongoDB or Gemini key required):

```bash
cd week-2/01-personalized-study-plan/server
npm test
```

## AI vs Application Responsibilities

- **JavaScript / Mongoose**: ObjectId & payload validation, inclusive UTC calendar day math, study-hour budget calculation, version conflict detection (`409`), approval state transitions (`409` on duplicate approval), and MongoDB persistence.
- **LangChain / Gemini**: Plain-text generation (study schedules, interview questions, interview answer feedback, rubric-grounded draft project reviews) strictly conditioned on verified database context.
