import { type Request, type Response } from "express";
import mongoose from "mongoose";
import { ChatSessionModel } from "../models/chatSession.js";
import { ChatModel } from "../models/chat.js";

export const getSessionsByUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;

    if (typeof userId !== "string" || !mongoose.isValidObjectId(userId)) {
      res.status(400).json({ error: "INVALID_ID", message: "Invalid userId" });
      return;
    }

    const sessions = await ChatSessionModel.find({ userId }).sort({ _id: -1 }).lean();

    res.status(200).json({ sessions });
  } catch (err) {
    console.error("[sessions] getSessionsByUser error:", err);
    res.status(500).json({ error: "INTERNAL_ERROR", message: "Failed to fetch sessions" });
  }
};

export const getMessagesBySession = async (req: Request, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;

    if (typeof sessionId !== "string" || !mongoose.isValidObjectId(sessionId)) {
      res.status(400).json({ error: "INVALID_ID", message: "Invalid sessionId" });
      return;
    }

    const messages = await ChatModel.find({ sessionId }).sort({ createdAt: 1 }).lean();

    res.status(200).json({ messages });
  } catch (err) {
    console.error("[sessions] getMessagesBySession error:", err);
    res.status(500).json({ error: "INTERNAL_ERROR", message: "Failed to fetch messages" });
  }
};
