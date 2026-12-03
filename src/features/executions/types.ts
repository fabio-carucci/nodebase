import type { GetStepTools } from "inngest";
import type { inngest } from "@/inngest/client";

export type WorkflowContext = Record<string, unknown>;

export type StepTools = GetStepTools<typeof inngest>;

export interface NodeExecutorParams<TData = Record<string, unknown>> {
  data: TData;
  nodeId: string;
  userId: string;
  context: WorkflowContext;
  step: StepTools;
  /**
   * Publish node statuses from inside a step callback: code outside steps runs
   * again every time Inngest resumes the function, and would re-send them.
   */
  publish: typeof inngest.realtime.publish;
}

export type NodeExecutor<TData = Record<string, unknown>> = (
  params: NodeExecutorParams<TData>,
) => Promise<WorkflowContext>;
