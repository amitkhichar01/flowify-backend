import mongoose from "mongoose";
import { ChatModel } from "../../models/chat.js";

/**
 * Fetch all messages for a user on a specific calendar date (UTC).
 * Returns a formatted string summary suitable for LLM context.
 */
export const toolGetPastConversations = async (
  userId: string,
  date: string // "YYYY-MM-DD"
): Promise<string> => {
  const startOfDay = new Date(`${date}T00:00:00.000Z`);
  const endOfDay = new Date(`${date}T23:59:59.999Z`);

  const messages = await ChatModel.find({
    userId: new mongoose.Types.ObjectId(userId),
    createdAt: { $gte: startOfDay, $lte: endOfDay },
  })
    .sort({ createdAt: 1 })
    .select("role content createdAt")
    .lean();

  if (!messages.length) {
    return `No conversations found for ${date}.`;
  }

  const lines = messages.map(
    (m) => `[${m.role.toUpperCase()}] ${(m as { content: string }).content}`
  );

  return `Conversation history for ${date}:\n\n${lines.join("\n")}`;
};
