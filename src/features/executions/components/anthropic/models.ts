import type { anthropic } from "@ai-sdk/anthropic";

type AnthropicModelId = Parameters<typeof anthropic>[0];

export const AVAILABLE_MODELS = [
  "claude-haiku-4-5",
  "claude-sonnet-4-5",
  "claude-opus-4-5",
  "claude-haiku-4-5-20251001",
  "claude-sonnet-4-5-20250929",
  "claude-opus-4-1",
  "claude-opus-4-1-20250805",
  "claude-sonnet-4-0",
  "claude-sonnet-4-20250514",
  "claude-opus-4-0",
  "claude-opus-4-20250514",
  "claude-3-7-sonnet-latest",
  "claude-3-7-sonnet-20250219",
  "claude-3-5-haiku-latest",
  "claude-3-5-haiku-20241022",
  "claude-3-haiku-20240307",
] as const satisfies readonly AnthropicModelId[];
