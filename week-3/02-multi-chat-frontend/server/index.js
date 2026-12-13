import "dotenv/config";
import { createApp } from "./app.js";

const app = createApp();
const PORT = process.env.PORT || 5005;

app.listen(PORT, () => {
  console.log(`Multi-Chat Server running on http://localhost:${PORT}`);
});
