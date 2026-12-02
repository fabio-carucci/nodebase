import { createNodeStatusChannel } from "./node-status";

export const manualTriggerChannel = createNodeStatusChannel(
  "manual-trigger-execution",
);
