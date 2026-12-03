import type { NodeExecutor } from "@/features/executions/types";

type GoogleFormTriggerData = Record<string, unknown>;

export const googleFormTriggerExecutor: NodeExecutor<
  GoogleFormTriggerData
> = async ({ context, step, report }) => {
  try {
    return await step.run("google-form-trigger", async () => {
      await report.loading(context);
      await report.success(context);
      return context;
    });
  } catch (error) {
    await report.error(error);
    throw error;
  }
};
