import type { google } from "@ai-sdk/google";

type GeminiModelId = Parameters<typeof google>[0];

// The first model is the cheapest and the default for new nodes.
export const AVAILABLE_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.8-flash",
] as const satisfies readonly GeminiModelId[];
