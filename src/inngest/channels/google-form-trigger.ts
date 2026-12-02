import { createNodeStatusChannel } from "./node-status";

export const googleFormTriggerChannel = createNodeStatusChannel(
  "google-form-trigger-execution",
);
