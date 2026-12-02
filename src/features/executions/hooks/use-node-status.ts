import { useRealtime } from "inngest/react";
import type { Realtime } from "inngest/realtime";
import type { NodeStatus } from "@/components/react-flow/node-status-indicator";
import { nodeStatusSchema } from "@/inngest/channels/node-status";

interface UseNodeStatusOptions {
  nodeId: string;
  refreshToken: () => Promise<Realtime.Subscribe.Token>;
}

export function useNodeStatus({
  nodeId,
  refreshToken,
}: UseNodeStatusOptions): NodeStatus {
  // The editor stays open across runs: the defaults would drop statuses
  // published while the tab is hidden and stop listening after the first run.
  const { messages } = useRealtime({
    token: refreshToken,
    topics: ["status"],
    pauseOnHidden: false,
    autoCloseOnTerminal: false,
  });

  for (let i = messages.all.length - 1; i >= 0; i--) {
    const parsed = nodeStatusSchema.safeParse(messages.all[i].data);
    if (parsed.success && parsed.data.nodeId === nodeId) {
      return parsed.data.status;
    }
  }

  return "initial";
}
