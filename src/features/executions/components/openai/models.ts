import type { openai } from "@ai-sdk/openai";

type OpenaiModelId = Parameters<typeof openai>[0];

export const AVAILABLE_MODELS = [
  "gpt-4.1-nano",
  "gpt-4.1-mini",
  "gpt-4o-mini",
  "gpt-3.5-turbo",
  "gpt-4.1",
  "gpt-4o",
  "gpt-4-turbo",
  "gpt-4",
  "o3-mini",
  "o3",
  "o1",
  "gpt-5-nano",
  "gpt-5-mini",
  "gpt-5",
] as const satisfies readonly OpenaiModelId[];
