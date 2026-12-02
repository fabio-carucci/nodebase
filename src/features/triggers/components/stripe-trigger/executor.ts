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
  await publish(stripeTriggerChannel({ userId }).status, {
    nodeId,
    status: "loading",
  });

  try {
    const result = await step.run("stripe-trigger", async () => {
      return context;
    });

    await publish(stripeTriggerChannel({ userId }).status, {
      nodeId,
      status: "success",
    });

    return result;
  } catch (error) {
    await publish(stripeTriggerChannel({ userId }).status, {
      nodeId,
      status: "error",
    });
    throw error;
  }
};
