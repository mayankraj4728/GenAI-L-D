import { createChatModel } from "./clients/llmClient.js";
import { createHelpdeskAgent } from "./services/helpdeskService.js";
import { createApp } from "./app.js";

const { llm, model } = createChatModel();
const agent = createHelpdeskAgent({ llm });
const app = createApp({ agent });

const PORT = process.env.PORT || 3004;
app.listen(PORT, () => {
  console.log(`University Helpdesk Agent running on http://localhost:${PORT} (model: ${model})`);
});
