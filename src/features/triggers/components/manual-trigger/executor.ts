import type { NodeExecutor } from "@/features/executions/types";

type ManualTriggerData = Record<string, unknown>;

export const manualTriggerExecutor: NodeExecutor<ManualTriggerData> = async ({
  context,
  step,
  report,
}) => {
  try {
    return await step.run("manual-trigger", async () => {
      await report.loading(context);
      await report.success(context);
      return context;
    });
  } catch (error) {
    await report.error(error);
    throw error;
  }
};
