import type { openai } from "@ai-sdk/openai";

type OpenaiModelId = Parameters<typeof openai>[0];

// The first model is the cheapest and the default for new nodes.
export const AVAILABLE_MODELS = [
  "gpt-5.4-nano",
  "gpt-5.4-mini",
  "gpt-5.4",
  "gpt-5.5",
] as const satisfies readonly OpenaiModelId[];

/**
 * Nodes keep the model id they were saved with; one that is no longer offered
 * (or never was) falls back to the default instead of reaching the provider.
 */
export const resolveModel = (id?: string): (typeof AVAILABLE_MODELS)[number] =>
  AVAILABLE_MODELS.find((model) => model === id) ?? AVAILABLE_MODELS[0];
