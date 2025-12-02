import "dotenv/config";
import z from "zod";

const envSchema = z.object({
  OPENAI_API_KEY: z.string().min(1),
  CHROME_DEBUG_PORT: z.string().min(1).default("9222"),
  CHROME_PROFILE: z.string().min(1).default("C:\\ChromeCDP\\Default"),
});

export type Env = z.infer<typeof envSchema>;

export const env = envSchema.parse(process.env);
