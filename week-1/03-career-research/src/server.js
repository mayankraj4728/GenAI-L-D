import { createClients } from "./clients/agentClients.js";
import { createCareerAgent } from "./services/careerService.js";
import { createApp } from "./app.js";

const { llm, searchTool, model } = createClients();
const agent = createCareerAgent({ llm, searchTool });
const app = createApp({ agent });

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => {
  console.log(`Career Research Assistant running on http://localhost:${PORT} (model: ${model})`);
});
