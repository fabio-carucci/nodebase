"use server";

import { anthropicChannel } from "@/inngest/channels/anthropic";
import { createNodeStatusToken } from "@/inngest/realtime-token";

export async function fetchAnthropicRealtimeToken() {
  return createNodeStatusToken(anthropicChannel);
}
