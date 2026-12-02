import { createNodeStatusChannel } from "./node-status";

export const stripeTriggerChannel = createNodeStatusChannel(
  "stripe-trigger-execution",
);
