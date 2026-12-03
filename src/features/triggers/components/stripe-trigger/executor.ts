import type { NodeExecutor } from "@/features/executions/types";

type StripeTriggerData = Record<string, unknown>;

export const stripeTriggerExecutor: NodeExecutor<StripeTriggerData> = async ({
  context,
  step,
  report,
}) => {
  try {
    return await step.run("stripe-trigger", async () => {
      await report.loading(context);
      await report.success(context);
      return context;
    });
  } catch (error) {
    await report.error(error);
    throw error;
  }
};
