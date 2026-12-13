import { createClients } from "./clients/agentClients.js";
import { createShoppingAgent } from "./services/shoppingService.js";
import { createApp } from "./app.js";

const { llm, searchTool, model } = createClients();
const agent = createShoppingAgent({ llm, searchTool });
const app = createApp({ agent });

const PORT = process.env.PORT || 3006;
app.listen(PORT, () => {
  console.log(`Shopping Advisor Agent running on http://localhost:${PORT} (model: ${model})`);
});
