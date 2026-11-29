import { GoogleGenAI } from "@google/genai";
import type { WebSearchResult } from "./firecrawlService.js";

const ai = new GoogleGenAI();

const MODEL = "gemini-3.5-flash-lite";

const buildSearchContext = (results: WebSearchResult[]): string => {
  if (!results.length) return "";

  const entries = results
    .map((r, i) => `[${i + 1}] ${r.title}\nURL: ${r.url}\nSnippet: ${r.description}`)
    .join("\n\n");

  return `Web search results (use these to inform your answer):\n\n${entries}\n\n`;
};

export const streamChatResponse = (
  message: string,
  webResults: WebSearchResult[] = []
): Promise<AsyncGenerator<import("@google/genai").GenerateContentResponse>> => {
  const searchContext = buildSearchContext(webResults);
  const userContent = searchContext ? `${searchContext}User question: ${message}` : message;

  return ai.models.generateContentStream({
    model: MODEL,
    contents: [{ role: "user", parts: [{ text: userContent }] }],
  });
};
