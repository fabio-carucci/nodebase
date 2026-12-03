import type { google } from "@ai-sdk/google";

type GeminiModelId = Parameters<typeof google>[0];

// The first model is the cheapest and the default for new nodes.
export const AVAILABLE_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.8-flash",
] as const satisfies readonly GeminiModelId[];

/**
 * Nodes keep the model id they were saved with; one that is no longer offered
 * (or never was) falls back to the default instead of reaching the provider.
 */
export const resolveModel = (id?: string): (typeof AVAILABLE_MODELS)[number] =>
  AVAILABLE_MODELS.find((model) => model === id) ?? AVAILABLE_MODELS[0];
