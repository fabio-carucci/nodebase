"use server";

import { geminiChannel } from "@/inngest/channels/gemini";
import { createNodeStatusToken } from "@/inngest/realtime-token";

export async function fetchGeminiRealtimeToken() {
  return createNodeStatusToken(geminiChannel);
}
