# Assignment 03 — AI Project Submission Review Dashboard

Independent MERN application where instructors save assignment rubrics (`Rubric`), store synthetic student project submissions (`Submission`), generate rubric-grounded AI draft reviews (`Review` with `status: "draft"`), and explicitly edit and approve feedback (`status: "approved"`).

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

- `POST /api/rubrics` (`201`) & `GET /api/rubrics` (`200`)
- `POST /api/submissions` (`201`) & `GET /api/submissions` (`200`)
- `POST /api/submissions/:id/reviews` (`201`) — generates and saves a draft `Review` (`status: "draft"`), supports generating comparison drafts without overwriting approved reviews
- `PATCH /api/reviews/:id/approve` (`200`) — body `{ "finalFeedback": "..." }`, marks review `approved` and updates submission to `reviewed` (rejects repeat approval with `409`)
- `GET /api/submissions/:id/reviews` (`200`) — lists all draft and approved reviews for a submission
