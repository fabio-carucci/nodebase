"use server";

import { manualTriggerChannel } from "@/inngest/channels/manual-trigger";
import { createNodeStatusToken } from "@/inngest/realtime-token";

export async function fetchManualTriggerRealtimeToken() {
  return createNodeStatusToken(manualTriggerChannel);
}
