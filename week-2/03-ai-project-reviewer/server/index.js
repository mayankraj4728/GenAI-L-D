import "dotenv/config";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";

const app = createApp();
const PORT = process.env.PORT || 5003;

try {
  await connectDB();
  app.listen(PORT, () => console.log("Project Review Dashboard API listening on", PORT));
} catch (err) {
  console.error("Database startup failed:", err.message);
  process.exit(1);
}
