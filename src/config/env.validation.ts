import { z } from "zod";

export const envSchema = z.object({
  NODE_ENV: z.enum(["DEVELOPMENT", "PRODUCTION"]),
  PORT: z.coerce.number().int().positive(),
  MONGODB_URL: z.string().min(1),
  GEMINI_API_KEY: z.string().min(1),
  FIRECRAWL_API_KEY: z.string().min(1),
});
