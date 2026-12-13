import { createGeminiClient } from "./clients/geminiClient.js";
import { createApp } from "./app.js";

const { ai, model } = createGeminiClient();
const app = createApp({ ai, model });

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Customer Support Assistant running on http://localhost:${PORT} (model: ${model})`);
});
