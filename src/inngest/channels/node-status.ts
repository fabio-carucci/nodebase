import { channel } from "inngest/realtime";
import z from "zod";

export const nodeStatusSchema = z.object({
  nodeId: z.string(),
  status: z.enum(["loading", "success", "error"]),
  error: z.string().optional(),
});

export const createNodeStatusChannel = (suffix: string) =>
  channel({
    name: ({ userId }: { userId: string }) => `user:${userId}:${suffix}`,
    topics: { status: { schema: nodeStatusSchema } },
  });

export type NodeStatusChannel = ReturnType<typeof createNodeStatusChannel>;
