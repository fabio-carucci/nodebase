import type { openai } from "@ai-sdk/openai";

type OpenaiModelId = Parameters<typeof openai>[0];

// The first model is the cheapest and the default for new nodes.
export const AVAILABLE_MODELS = [
  "gpt-5.4-nano",
  "gpt-5.4-mini",
  "gpt-5.4",
  "gpt-5.5",
] as const satisfies readonly OpenaiModelId[];
