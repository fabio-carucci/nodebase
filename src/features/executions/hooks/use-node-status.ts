import { useRealtime } from "inngest/react";
import { useMemo, useState } from "react";
import type { NodeStatus } from "@/components/react-flow/node-status-indicator";
import { nodeStatusSchema } from "@/inngest/channels/node-status";
import {
  guardTokenRefresh,
  type TokenRefresh,
} from "../lib/guard-token-refresh";

const withHint = (message: string) =>
  /select a credential/i.test(message)
    ? `${message}. Open the node settings to pick one.`
    : message;

interface UseNodeStatusOptions {
  nodeId: string;
  refreshToken: TokenRefresh;
}

export function useNodeStatus({ nodeId, refreshToken }: UseNodeStatusOptions): {
  status: NodeStatus;
  error?: string;
} {
  // Without a session every reconnect would ask for a token again, forever.
  const [signedOut, setSignedOut] = useState(false);
  const token = useMemo(
    () => guardTokenRefresh(refreshToken, () => setSignedOut(true)),
    [refreshToken],
  );

  // The editor stays open across runs: the defaults would drop statuses
  // published while the tab is hidden and stop listening after the first run.
  const { messages } = useRealtime({
    token,
    enabled: !signedOut,
    topics: ["status"],
    pauseOnHidden: false,
    autoCloseOnTerminal: false,
  });

  for (let i = messages.all.length - 1; i >= 0; i--) {
    const parsed = nodeStatusSchema.safeParse(messages.all[i].data);
    if (parsed.success && parsed.data.nodeId === nodeId) {
      return {
        status: parsed.data.status,
        error: parsed.data.error && withHint(parsed.data.error),
      };
    }
  }

  return { status: "initial" };
}
