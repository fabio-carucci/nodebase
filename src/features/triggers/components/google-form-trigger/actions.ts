"use server";

import { googleFormTriggerChannel } from "@/inngest/channels/google-form-trigger";
import { createNodeStatusToken } from "@/inngest/realtime-token";

export async function fetchGoogleFormTriggerRealtimeToken() {
  return createNodeStatusToken(googleFormTriggerChannel);
}
