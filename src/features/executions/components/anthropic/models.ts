import type { anthropic } from "@ai-sdk/anthropic";

type AnthropicModelId = Parameters<typeof anthropic>[0];

// The first model is the cheapest and the default for new nodes.
export const AVAILABLE_MODELS = [
  "claude-haiku-5-5",
  "claude-sonnet-5-5",
  "claude-opus-5-5",
] as const satisfies readonly AnthropicModelId[];

/**
 * Nodes keep the model id they were saved with; one that is no longer offered
 * (or never was) falls back to the default instead of reaching the provider.
 */
export const resolveModel = (id?: string): (typeof AVAILABLE_MODELS)[number] =>
  AVAILABLE_MODELS.find((model) => model === id) ?? AVAILABLE_MODELS[0];
