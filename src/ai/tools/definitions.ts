import type { Interactions } from "@google/genai";

export const pipelineTools: Interactions.Tool[] = [
  {
    type: "function",
    name: "web_search",
    description:
      "Search the internet for a query and return relevant web pages, including their URLs, titles, snippets, and available content. Use this tool to discover reliable and up-to-date sources.",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "A specific search query targeting the information needed.",
        },
      },
      required: ["query"],
    },
  },
  {
    type: "function",
    name: "web_scrap",
    description: "Extract readable content and information from a specific webpage URL.",
    parameters: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "The exact webpage URL obtained from web_search that needs to be scraped.",
        },
      },
      required: ["url"],
    },
  },
  {
    type: "function",
    name: "get_past_conversation",
    description: "Retrieve the user's previous conversation history for a specific date.",
    parameters: {
      type: "object",
      properties: {
        date: {
          type: "string",
          description:
            "The requested conversation date in YYYY-MM-DD format.",
        },
      },
      required: ["date"],
    },
  },
];
