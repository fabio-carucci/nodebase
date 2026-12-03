import type { anthropic } from "@ai-sdk/anthropic";

type AnthropicModelId = Parameters<typeof anthropic>[0];

// The first model is the cheapest and the default for new nodes.
export const AVAILABLE_MODELS = [
  "claude-haiku-5-5",
  "claude-sonnet-5-5",
  "claude-opus-5-5",
] as const satisfies readonly AnthropicModelId[];
