import { GoogleGenAI, type Interactions } from "@google/genai";
import { pipelineTools } from "./tools/definitions.js";
import { toolWebScrap, toolWebSearch, type WebSearchResult } from "./tools/webSearch.js";
import { toolGetPastConversation } from "./tools/pastConversations.js";
import { systemPrompt } from "./prompts/system.js";

const MODEL = "gemini-3.5-flash-lite";
const MAX_TOOL_ROUNDS = 10;

const ai = new GoogleGenAI();

export interface PipelineCallbacks {
  onToolCall?: (name: string) => void;
  onSources?: (sources: WebSearchResult[]) => void;
}

export interface PipelineResult {
  stream: AsyncGenerator<Interactions.InteractionSSEEvent>;
  sources: WebSearchResult[];
}

export const runPipeline = async (
  message: string,
  userId: string,
  callbacks: PipelineCallbacks = {}
): Promise<PipelineResult> => {
  const collectedSources: WebSearchResult[] = [];

  // Parse function arguments safely
  const parseArgs = (value: any) => {
    if (typeof value === "string") {
      try {
        return JSON.parse(value);
      } catch {
        return {};
      }
    }

    return value && typeof value === "object" ? value : {};
  };

  // Execute the requested tool
  const executeTool = async (call: any) => {
    const args = parseArgs(call.arguments);

    callbacks.onToolCall?.(call.name);

    try {
      let result: any;

      switch (call.name) {
        case "web_search": {
          result = await toolWebSearch(args.query);

          // Collect search results for frontend citations
          const searchResults = Array.isArray(result) ? result : (result?.results ?? []);

          collectedSources.push(...searchResults);

          callbacks.onSources?.(searchResults);

          break;
        }

        case "web_scrap": {
          result = await toolWebScrap(args.url);
          break;
        }

        case "get_past_conversation": {
          result = await toolGetPastConversation(userId, args.date);
          break;
        }

        default:
          throw new Error(`Unknown tool: ${call.name}`);
      }

      return {
        type: "function_result" as const,
        name: call.name,
        call_id: call.id,
        result: {
          content: [
            {
              type: "text",
              text: JSON.stringify(result ?? null),
            },
          ],
        },
      };
    } catch (error: any) {
      console.error(`Tool execution failed: ${call.name}`, error);

      // Return the error to the LLM so it can recover
      return {
        type: "function_result" as const,
        name: call.name,
        call_id: call.id,
        result: {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                error: error.message || "Tool execution failed",
                tool: call.name,
              }),
            },
          ],
        },
      };
    }
  };

  // Agentic streaming loop
  const stream = async function* () {
    let previousInteractionId: string | undefined;

    let nextInput: any = message;

    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const interactionStream = await ai.interactions.create({
        model: MODEL,

        ...(round === 0
          ? {
              system_instruction: systemPrompt,
              tools: pipelineTools,
            }
          : {
              previous_interaction_id: previousInteractionId,
            }),

        input: nextInput,
        stream: true,
      });

      let interactionId: string | undefined;

      // Store function calls from the current interaction
      const functionCalls = new Map<string, any>();

      // Consume streaming events
      for await (const event of interactionStream) {
        const e = event as any;

        // Get interaction ID
        if (e.event_type === "interaction.created") {
          interactionId = e.interaction.id;
        }

        // Detect function calls
        if (e.event_type === "step.start") {
          const step = e.step;

          if (step.type === "function_call") {
            functionCalls.set(step.id, {
              id: step.id,
              name: step.name,
              arguments: step.arguments ?? {},
              argumentsText: "",
            });
          }
        }

        // Accumulate function arguments
        if (e.event_type === "step.delta") {
          const delta = e.delta;

          if (delta.type === "arguments_delta") {
            // Find the active function call
            const calls = Array.from(functionCalls.values());
            const activeCall = calls[calls.length - 1];

            if (activeCall) {
              activeCall.argumentsText += delta.arguments;
            }
          }
        }

        // Yield events to the frontend
        yield event;
      }

      // No more function calls. Model has finished responding.
      if (functionCalls.size === 0) {
        return;
      }

      if (!interactionId) {
        throw new Error("Missing interaction ID");
      }

      // Prepare function results
      const calls = Array.from(functionCalls.values());

      const functionResults = await Promise.all(
        calls.map(async (call) => {
          if (call.argumentsText) {
            call.arguments = parseArgs(call.argumentsText);
          }

          return executeTool(call);
        })
      );

      // Continue the same interaction with tool results
      previousInteractionId = interactionId;
      nextInput = functionResults;

      console.log(
        `Tool round ${round + 1}:`,
        calls.map((call) => call.name)
      );
    }

    throw new Error(`Maximum tool rounds (${MAX_TOOL_ROUNDS}) exceeded`);
  };

  return {
    stream: stream(),
    sources: collectedSources,
  };
};
