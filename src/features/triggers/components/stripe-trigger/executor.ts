import type { NodeExecutor } from "@/features/executions/types";
import { stripeTriggerChannel } from "@/inngest/channels/stripe-trigger";

type StripeTriggerData = Record<string, unknown>;

export const stripeTriggerExecutor: NodeExecutor<StripeTriggerData> = async ({
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  try {
    return await step.run("stripe-trigger", async () => {
      await publish(stripeTriggerChannel({ userId }).status, {
        nodeId,
        status: "loading",
      });
      await publish(stripeTriggerChannel({ userId }).status, {
        nodeId,
        status: "success",
      });
      return context;
    });
  } catch (error) {
    await publish(stripeTriggerChannel({ userId }).status, {
      nodeId,
      status: "error",
    });
    throw error;
  }
};
