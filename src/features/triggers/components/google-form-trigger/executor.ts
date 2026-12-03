import type { NodeExecutor } from "@/features/executions/types";
import { googleFormTriggerChannel } from "@/inngest/channels/google-form-trigger";

type GoogleFormTriggerData = Record<string, unknown>;

export const googleFormTriggerExecutor: NodeExecutor<
  GoogleFormTriggerData
> = async ({ nodeId, userId, context, step, publish }) => {
  try {
    return await step.run("google-form-trigger", async () => {
      await publish(googleFormTriggerChannel({ userId }).status, {
        nodeId,
        status: "loading",
      });
      await publish(googleFormTriggerChannel({ userId }).status, {
        nodeId,
        status: "success",
      });
      return context;
    });
  } catch (error) {
    await publish(googleFormTriggerChannel({ userId }).status, {
      nodeId,
      status: "error",
    });
    throw error;
  }
};
