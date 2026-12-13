import { getChatModel } from "./clients/llmClient.js";
import { createApp } from "./app.js";

const app = createApp({ getLlmFn: getChatModel });
const PORT = process.env.PORT || 5004;

app.listen(PORT, () => {
  console.log(`Memory-Enabled Coding Tutor listening on http://localhost:${PORT}`);
});
