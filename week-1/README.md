# Week 1 — GenAI Assignments

Solutions for all six Week 1 AI Engineering backend assignments built with Node.js (ES Modules), Express, Google Gemini SDK (`@google/genai`), LangChain (`langchain`, `@langchain/google`, `@langchain/core`), Tavily (`@langchain/tavily`), and Zod.

## Assignments

| # | Folder | Endpoint | Default Port | Core Stack |
| --- | --- | --- | --- | --- |
| 01 | [01-customer-support](./01-customer-support/) | `POST /support/reply` | `3001` | `@google/genai`, Express |
| 02 | [02-interview-evaluator](./02-interview-evaluator/) | `POST /interview/evaluate` | `3002` | `langchain`, `@langchain/google`, Express |
| 03 | [03-career-research](./03-career-research/) | `POST /career/analyze` | `3003` | `createAgent`, `@langchain/tavily`, `@langchain/google`, Express |
| 04 | [04-university-helpdesk](./04-university-helpdesk/) | `POST /helpdesk/chat` | `3004` | `createAgent`, custom `tool`, `zod`, Express |
| 05 | [05-expense-assistant](./05-expense-assistant/) | `POST /expenses/chat` | `3005` | `createAgent`, 4+ custom tools, `zod`, Express |
| 06 | [06-shopping-advisor](./06-shopping-advisor/) | `POST /shopping/chat` | `3006` | `createAgent`, 3+ custom tools + `TavilySearch`, `zod`, Express |

## Prerequisites

- Node.js 20+ (tested on Node.js v26)
- A Google Gemini API key (`GEMINI_API_KEY`)
- A Tavily API key (`TAVILY_API_KEY`, required for Assignments 03 and 06)

## Quick Start (Per Assignment)

Each assignment is an independent Node.js project with its own `package.json`, `.env.example`, `.gitignore`, source code, tests, and `README.md`.

```bash
cd week-1/01-customer-support
npm install
cp .env.example .env
# Add your real API key(s) to .env
npm start
```

Run automated tests for any assignment (no live API keys required; tests validate deterministic business logic, Zod schemas, tool execution, input validation, and HTTP error/success handling):

```bash
npm test
```

## Common API Conventions

- All endpoints accept `application/json` and validate inputs before invoking any LLM or agent.
- Invalid requests return **HTTP 400** with `{ "error": "..." }`.
- Upstream AI errors or empty AI outputs return **HTTP 502** with `{ "error": "..." }`.
- Successful requests return **HTTP 200** with `{ "response": "<non-empty string>" }`.
- Agent endpoints extract only the final assistant text and log tool calls on the server console without exposing raw tool traces to clients.
