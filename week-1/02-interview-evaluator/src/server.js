import { createChatModel } from "./clients/llmClient.js";
import { createApp } from "./app.js";

const { llm, model } = createChatModel();
const app = createApp({ llm });

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
  console.log(`Interview Evaluator running on http://localhost:${PORT} (model: ${model})`);
});
