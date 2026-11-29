import mongoose from "mongoose";
import { UserModel } from "../../models/user.js";

/**
 * Read the persistent memory string for a user.
 */
export const toolReadMemory = async (userId: string): Promise<string> => {
  const user = await UserModel.findById(new mongoose.Types.ObjectId(userId))
    .select("memory")
    .lean();

  return user?.memory ?? "";
};

/**
 * Overwrite the persistent memory string for a user.
 * The LLM is responsible for merging old + new facts before calling this.
 */
export const toolUpdateMemory = async (userId: string, memory: string): Promise<void> => {
  await UserModel.updateOne(
    { _id: new mongoose.Types.ObjectId(userId) },
    { $set: { memory } }
  );
};
