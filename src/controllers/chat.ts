import { type Request, type Response } from "express";
import mongoose from "mongoose";
import { chatRequestSchema } from "./chatValidators.js";
import { runPipeline } from "../ai/pipeline.js";
import { ChatSessionModel } from "../models/chatSession.js";
import { ChatModel } from "../models/chat.js";
import type { WebSearchResult } from "../services/firecrawlService.js";

export const chatStream = async (req: Request, res: Response): Promise<void> => {
  const parsed = chatRequestSchema.safeParse({ body: req.body });

  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error });
    return;
  }

  const { message, userId, sessionId: incomingSessionId } = parsed.data.body;

  // ── SSE headers ────────────────────────────────────────────────────────────
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const send = (event: string, data?: unknown): void => {
    res.write(`event: ${event}\n`);
    if (data !== undefined) res.write(`data: ${JSON.stringify(data)}\n`);
    res.write("\n");
  };

  let sessionId: string;

  try {
    // ── 1. Resolve / create session ─────────────────────────────────────────
    if (incomingSessionId) {
      sessionId = incomingSessionId;
    } else {
      const session = await ChatSessionModel.create({
        userId: new mongoose.Types.ObjectId(userId),
        title: message.slice(0, 60),
      });
      sessionId = session._id.toString();
      send("session", { sessionId, title: session.title });
    }

    const userObjectId = new mongoose.Types.ObjectId(userId);
    const sessionObjectId = new mongoose.Types.ObjectId(sessionId);

    // ── 2. Save user message ─────────────────────────────────────────────────
    await ChatModel.create({
      sessionId: sessionObjectId,
      userId: userObjectId,
      role: "user",
      content: message,
    });

    // ── 3. Run agentic pipeline ──────────────────────────────────────────────
    const allSources: WebSearchResult[] = [];

    const { stream, sources } = await runPipeline(message, userId, {
      onToolCall: (name) => {
        send("tool", { name });
      },
      onSources: (results) => {
        allSources.push(...results);
        send("sources", { sources: results });
      },
    });

    // Merge any sources returned after the loop (de-dup by url)
    for (const s of sources) {
      if (!allSources.find((x) => x.url === s.url)) allSources.push(s);
    }

    // ── 4. Stream final LLM response to client ───────────────────────────────
    let accumulated = "";
    for await (const chunk of stream) {
      if (chunk.text) {
        accumulated += chunk.text;
        send("delta", { text: chunk.text });
      }
    }

    // ── 5. Save assistant message ────────────────────────────────────────────
    await ChatModel.create({
      sessionId: sessionObjectId,
      userId: userObjectId,
      role: "assistant",
      content: accumulated,
      metadata: { sources: allSources },
    });

    send("done");
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Stream failed";
    console.error("[chat] stream error:", err);
    send("error", { message: msg });
  } finally {
    res.end();
  }
};
