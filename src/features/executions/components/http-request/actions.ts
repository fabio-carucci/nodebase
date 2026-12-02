"use server";

import { httpRequestChannel } from "@/inngest/channels/http-request";
import { createNodeStatusToken } from "@/inngest/realtime-token";

export async function fetchHttpRequestRealtimeToken() {
  return createNodeStatusToken(httpRequestChannel);
}
