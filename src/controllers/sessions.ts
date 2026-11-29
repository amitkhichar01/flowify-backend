import { type Request, type Response } from "express";
import mongoose from "mongoose";
import { ChatSessionModel } from "../models/chatSession.js";
import { ChatModel } from "../models/chat.js";

export const getSessionsByUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;

    if (!mongoose.isValidObjectId(userId)) {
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

    if (!mongoose.isValidObjectId(sessionId)) {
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

/**
 * GET /api/sessions/user/:userId/date/:date
 * Fetch all messages for a user on a specific date (YYYY-MM-DD, UTC).
 * Read-only endpoint — no writes.
 */
export const getMessagesByDate = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, date } = req.params;

    if (!mongoose.isValidObjectId(userId)) {
      res.status(400).json({ error: "INVALID_ID", message: "Invalid userId" });
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: "INVALID_DATE", message: "Date must be YYYY-MM-DD" });
      return;
    }

    const startOfDay = new Date(`${date}T00:00:00.000Z`);
    const endOfDay = new Date(`${date}T23:59:59.999Z`);

    const messages = await ChatModel.find({
      userId: new mongoose.Types.ObjectId(userId),
      createdAt: { $gte: startOfDay, $lte: endOfDay },
    })
      .sort({ createdAt: 1 })
      .lean();

    res.status(200).json({ date, messages });
  } catch (err) {
    console.error("[sessions] getMessagesByDate error:", err);
    res.status(500).json({ error: "INTERNAL_ERROR", message: "Failed to fetch messages" });
  }
};
