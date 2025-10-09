"use server";

import { generateText } from "ai";
import { createDeepSeek } from "@ai-sdk/deepseek";

type GenerateInput = {
  prompt: string;
};

export async function generateContentAction(
  input: GenerateInput
): Promise<string> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error("Missing DEEPSEEK_API_KEY in environment");
  }

  const deepseek = createDeepSeek({ apiKey });

  const { text } = await generateText({
    model: deepseek("deepseek-chat"),
    prompt: input.prompt || "",
  });

  return text;
}