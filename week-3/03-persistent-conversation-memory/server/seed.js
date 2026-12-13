import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import Conversation from "./models/Conversation.js";
import Message from "./models/Message.js";

async function seed() {
  await connectDB();

  const sampleId = "sample-closures-chat";
  const existing = await Conversation.exists({ _id: sampleId });
  if (!existing) {
    await Conversation.create({
      _id: sampleId,
      title: "Explain JavaScript closures simply"
    });
    await Message.create({
      conversationId: sampleId,
      role: "user",
      content: "Explain JavaScript closures simply."
    });
    await Message.create({
      conversationId: sampleId,
      role: "assistant",
      content:
        "A closure is a function that retains access to variables from its outer lexical scope even after the outer function has returned."
    });
    console.log("Seeded synthetic conversation:", sampleId);
  } else {
    console.log("Synthetic conversation already exists:", sampleId);
  }

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
