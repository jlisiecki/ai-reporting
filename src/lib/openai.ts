import { env } from "@/env";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";

export const openai = createOpenAI({
  apiKey: env.OPENAI_API_KEY,
});

export default function ask(prompt: string) {
  return generateText({
    model: openai("gpt-5"),
    prompt,
  });
}
