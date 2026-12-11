import { createOpenAI } from "@ai-sdk/openai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";

export interface ResolvedAIProvider {
  model: LanguageModel;
  providerName: "openai" | "google" | "openrouter";
  modelId: string;
}

export function resolveAIProvider(): ResolvedAIProvider | null {
  const preferred = (process.env.AI_PROVIDER ?? "").toLowerCase();

  if (
    (preferred === "google" || (!preferred && process.env.GOOGLE_GENERATIVE_AI_API_KEY)) &&
    process.env.GOOGLE_GENERATIVE_AI_API_KEY
  ) {
    const google = createGoogleGenerativeAI({
      apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    });
    const modelId = process.env.AI_MODEL || "gemini-2.5-flash";
    return { model: google(modelId), providerName: "google", modelId };
  }

  if (
    (preferred === "openrouter" || (!preferred && process.env.OPENROUTER_API_KEY)) &&
    process.env.OPENROUTER_API_KEY
  ) {
    const openrouter = createOpenAICompatible({
      name: "openrouter",
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: process.env.OPENROUTER_API_KEY,
    });
    const modelId = process.env.OPENROUTER_MODEL || process.env.AI_MODEL || "openai/gpt-4o-mini";
    return { model: openrouter(modelId), providerName: "openrouter", modelId };
  }

  if (process.env.OPENAI_API_KEY) {
    const openai = createOpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    const modelId = process.env.AI_MODEL || "gpt-4o-mini";
    return { model: openai(modelId), providerName: "openai", modelId };
  }

  return null;
}
