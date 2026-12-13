# Assignment 02 — AI Interview Preparation Workspace

Independent MERN application with saved interview profiles (`InterviewProfile`), tailored question-set generation (`PracticeSet`), rubric-grounded answer evaluation (`AnswerReview`), and persistent feedback history.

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

- `POST /api/profiles` (`201`) — create validated profile (`role`, `experienceLevel`, `topics`)
- `GET /api/profiles` (`200`) — list saved profiles
- `POST /api/practice/generate` (`201`) — `{ "profileId", "questionCount" (1-10), "rubricType" ("conceptual" | "coding") }`
- `POST /api/practice/review` (`201`) — `{ "profileId", "question", "answer", "rubricType" }`
- `GET /api/profiles/:id/reviews` (`200`) — list saved reviews for profile
- `GET /api/profiles/:id/practice-sets` (`200`) — list saved practice sets for profile
