"use server";

import { openaiChannel } from "@/inngest/channels/openai";
import { createNodeStatusToken } from "@/inngest/realtime-token";

export async function fetchOpenaiRealtimeToken() {
  return createNodeStatusToken(openaiChannel);
}
