import { z } from "zod";

export const chatRequestSchema = z.object({
  body: z.object({
    message:   z.string().min(1),
    userId:    z.string().min(1),
    sessionId: z.string().optional(), // absent = start a new session
  }),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>["body"];
