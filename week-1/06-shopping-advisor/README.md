# Assignment 06 — AI Shopping Advisor and Market Comparison Agent

Express backend using LangChain `createAgent()`, three internal store tools (`search_product`, `filter_products`, `check_stock`), a bonus `calculate_bundle_price` tool, Zod validation, `TavilySearch` for external market comparison, and `@langchain/google` (`ChatGoogle`).

## Setup

```bash
npm install
cp .env.example .env
# Set GEMINI_API_KEY, TAVILY_API_KEY, and optional GEMINI_MODEL in .env
npm start
```

Server runs on `http://localhost:3006` by default.

## Tests

```bash
npm test
```

## API Endpoint

### `POST /shopping/chat`

Request body:

```json
{
  "prompt": "I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?"
}
```

Response (`200 OK`):

```json
{
  "response": "..."
}
```

## Sample Test Requests

1. Direct store price lookup:
```bash
curl -X POST http://localhost:3006/shopping/chat -H "Content-Type: application/json" -d '{"prompt":"What is the price of MacBook Air?"}'
```
2. Inclusive budget filter (`<= 60000`):
```bash
curl -X POST http://localhost:3006/shopping/chat -H "Content-Type: application/json" -d '{"prompt":"Show laptops under or equal to INR 60,000."}'
```
3. Stock check:
```bash
curl -X POST http://localhost:3006/shopping/chat -H "Content-Type: application/json" -d '{"prompt":"Is Dell Inspiron available?"}'
```
4. Multi-constraint recommendation (budget + RAM + stock):
```bash
curl -X POST http://localhost:3006/shopping/chat -H "Content-Type: application/json" -d '{"prompt":"I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?"}'
```
5. External market comparison (internal + Tavily):
```bash
curl -X POST http://localhost:3006/shopping/chat -H "Content-Type: application/json" -d '{"prompt":"Compare your store price for ASUS Vivobook with current online prices in India."}'
```
6. Bundle recommendation within budget (laptop + accessories):
```bash
curl -X POST http://localhost:3006/shopping/chat -H "Content-Type: application/json" -d '{"prompt":"Recommend an available laptop and accessories together within INR 60,000."}'
```
7. General knowledge (direct LLM response without search):
```bash
curl -X POST http://localhost:3006/shopping/chat -H "Content-Type: application/json" -d '{"prompt":"What is an operating system?"}'
```
