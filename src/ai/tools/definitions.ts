import type { Tool } from "@google/genai";

/**
 * All tool definitions declared to the LLM.
 * Uses `parametersJsonSchema` (accepts plain OpenAPI JSON schema objects)
 * instead of `parameters` (requires the SDK's `Schema` type with uppercase Type enum).
 */
export const pipelineTools: Tool[] = [
  {
    functionDeclarations: [
      {
        name: "generate_search_queries",
        description:
          "Generate up to 5 focused web search queries that would help answer the user's message. Call this first if the question requires up-to-date information, facts, or research.",
        parametersJsonSchema: {
          type: "object",
          properties: {
            queries: {
              type: "array",
              items: { type: "string" },
              description: "List of search query strings (max 5).",
            },
          },
          required: ["queries"],
        },
      },
      {
        name: "web_search",
        description:
          "Search the web for a single query and return a list of relevant URLs with titles and snippets.",
        parametersJsonSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "The search query string.",
            },
          },
          required: ["query"],
        },
      },
      {
        name: "scrape_url",
        description:
          "Scrape and extract the main content from a URL. Use after web_search to get detailed information from relevant pages.",
        parametersJsonSchema: {
          type: "object",
          properties: {
            url: {
              type: "string",
              description: "The full URL to scrape.",
            },
          },
          required: ["url"],
        },
      },
      {
        name: "read_memory",
        description:
          "Read the persistent memory for this user. Contains personal facts and preferences the user has shared in past conversations (e.g. name, occupation, preferences).",
        parametersJsonSchema: {
          type: "object",
          properties: {},
          required: [],
        },
      },
      {
        name: "update_memory",
        description:
          "Update the user's persistent memory with new facts or preferences learned from this conversation. Only store information that is genuinely useful across future sessions (name, preferences, stated facts about the user). Merge with existing memory — do not discard old facts.",
        parametersJsonSchema: {
          type: "object",
          properties: {
            memory: {
              type: "string",
              description:
                "The complete updated memory string. Write it as a compact, structured plain-text list of facts about the user.",
            },
          },
          required: ["memory"],
        },
      },
      {
        name: "get_past_conversations",
        description:
          "Retrieve the user's conversation history for a specific date. Use when the user refers to something they discussed before or asks about past interactions.",
        parametersJsonSchema: {
          type: "object",
          properties: {
            date: {
              type: "string",
              description:
                "The date to retrieve conversations for, in YYYY-MM-DD format (e.g. '2026-11-28').",
            },
          },
          required: ["date"],
        },
      },
    ],
  },
];
