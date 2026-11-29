import { GoogleGenAI, type Content, type Part } from "@google/genai";
import { pipelineTools } from "./tools/definitions.js";
import { toolWebSearch, toolScrapeUrl } from "./tools/webSearch.js";
import { toolReadMemory, toolUpdateMemory } from "./tools/memory.js";
import { toolGetPastConversations } from "./tools/pastConversations.js";
import { systemPrompt } from "./prompts/system.js";
import type { WebSearchResult } from "../services/firecrawlService.js";

const ai = new GoogleGenAI();
const MODEL = "gemini-3.5-flash-lite";

/* ── Types ────────────────────────────────────────────────────────────────── */

export interface PipelineCallbacks {
  /** Called each time a tool is about to execute. */
  onToolCall?: (name: string, args: Record<string, unknown>) => void;
  /** Called with web search results so the controller can emit a `sources` SSE event. */
  onSources?: (sources: WebSearchResult[]) => void;
}

export interface PipelineResult {
  /** Final streaming response generator. */
  stream: AsyncGenerator<import("@google/genai").GenerateContentResponse>;
  /** All web sources collected across all tool calls. */
  sources: WebSearchResult[];
}

/* ── Tool dispatcher ─────────────────────────────────────────────────────── */

async function dispatchTool(
  name: string,
  args: Record<string, unknown>,
  userId: string,
  collectedSources: WebSearchResult[],
  callbacks: PipelineCallbacks
): Promise<Record<string, unknown>> {
  callbacks.onToolCall?.(name, args);

  switch (name) {
    case "generate_search_queries": {
      const queries = (args.queries as string[]) ?? [];
      return { queries };
    }

    case "web_search": {
      const results = await toolWebSearch(args.query as string);
      collectedSources.push(...results);
      callbacks.onSources?.(results);
      return { results };
    }

    case "scrape_url": {
      const content = await toolScrapeUrl(args.url as string);
      return { url: args.url, content };
    }

    case "read_memory": {
      const memory = await toolReadMemory(userId);
      return { memory: memory || "No memory stored yet." };
    }

    case "update_memory": {
      await toolUpdateMemory(userId, args.memory as string);
      return { success: true };
    }

    case "get_past_conversations": {
      const history = await toolGetPastConversations(userId, args.date as string);
      return { history };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

/* ── Agentic pipeline ────────────────────────────────────────────────────── */

/**
 * Run the full agentic pipeline for a user message.
 *
 * Loop:
 *  1. Send conversation to LLM with tools.
 *  2. If the model calls tools → execute all in parallel, append results, repeat.
 *  3. If the model returns text → stream it back.
 */
export const runPipeline = async (
  message: string,
  userId: string,
  callbacks: PipelineCallbacks = {}
): Promise<PipelineResult> => {
  const collectedSources: WebSearchResult[] = [];

  const contents: Content[] = [{ role: "user", parts: [{ text: message }] }];

  // Tool-calling loop — capped at 10 iterations
  for (let iteration = 0; iteration < 10; iteration++) {
    const response = await ai.models.generateContent({
      model: MODEL,
      systemInstruction: systemPrompt,
      tools: pipelineTools,
      contents,
    });

    console.log("first reponse", response);

    const functionCalls = response.functionCalls;

    // ── Function call turn ────────────────────────────────────────────────
    if (functionCalls && functionCalls.length > 0) {
      // Append the model's response turn (contains the function calls)
      const modelParts: Part[] = functionCalls.map((fc) => ({
        functionCall: fc,
      }));
      contents.push({ role: "model", parts: modelParts });

      // Execute all function calls in parallel
      const toolResultParts: Part[] = await Promise.all(
        functionCalls.map(async (fc) => {
          const result = await dispatchTool(
            fc.name ?? "",
            (fc.args ?? {}) as Record<string, unknown>,
            userId,
            collectedSources,
            callbacks
          );
          return {
            functionResponse: {
              name: fc.name,
              response: result,
            },
          } satisfies Part;
        })
      );

      contents.push({ role: "user", parts: toolResultParts });
      continue;
    }

    // ── Final text answer — stream it ────────────────────────────────────
    if (response.text) {
      // Re-run as a stream so the controller can pipe deltas to SSE
      const stream = await ai.models.generateContentStream({
        model: MODEL,
        systemInstruction: systemPrompt,
        contents,
      });

      return { stream, sources: collectedSources };
    }

    // Empty response — exit loop
    break;
  }

  // Should not reach here with a well-behaved model
  const emptyStream = (async function* () {})();
  return {
    stream: emptyStream as AsyncGenerator<import("@google/genai").GenerateContentResponse>,
    sources: collectedSources,
  };
};
