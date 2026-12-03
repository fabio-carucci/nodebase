import type { NodeExecutor } from "@/features/executions/types";
import { manualTriggerChannel } from "@/inngest/channels/manual-trigger";

type ManualTriggerData = Record<string, unknown>;

export const manualTriggerExecutor: NodeExecutor<ManualTriggerData> = async ({
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  try {
    return await step.run("manual-trigger", async () => {
      await publish(manualTriggerChannel({ userId }).status, {
        nodeId,
        status: "loading",
      });
      await publish(manualTriggerChannel({ userId }).status, {
        nodeId,
        status: "success",
      });
      return context;
    });
  } catch (error) {
    await publish(manualTriggerChannel({ userId }).status, {
      nodeId,
      status: "error",
    });
    throw error;
  }
};
