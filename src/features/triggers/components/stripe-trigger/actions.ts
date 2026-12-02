"use server";

import { stripeTriggerChannel } from "@/inngest/channels/stripe-trigger";
import { createNodeStatusToken } from "@/inngest/realtime-token";

export async function fetchStripeTriggerRealtimeToken() {
  return createNodeStatusToken(stripeTriggerChannel);
}
