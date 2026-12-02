import { createNodeStatusChannel } from "./node-status";

export const httpRequestChannel = createNodeStatusChannel(
  "http-request-execution",
);
