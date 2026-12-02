import "server-only";
import { getSubscriptionToken } from "inngest/realtime";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import type { NodeStatusChannel } from "./channels/node-status";
import { inngest } from "./client";

export async function createNodeStatusToken(channelDef: NodeStatusChannel) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) throw new Error("Unauthorized");

  // A server action can only return plain data, so the token carries the
  // channel name rather than the channel instance and its schema.
  return getSubscriptionToken(inngest, {
    channel: channelDef({ userId: session.user.id }).name,
    topics: ["status"],
  });
}
