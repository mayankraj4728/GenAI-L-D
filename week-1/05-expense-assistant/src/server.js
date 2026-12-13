import { createChatModel } from "./clients/llmClient.js";
import { createExpenseAgent } from "./services/expenseService.js";
import { createApp } from "./app.js";

const { llm, model } = createChatModel();
const { agent } = createExpenseAgent({ llm });
const app = createApp({ agent });

const PORT = process.env.PORT || 3005;
app.listen(PORT, () => {
  console.log(`Smart Expense Assistant running on http://localhost:${PORT} (model: ${model})`);
});
