import "server-only";
import { NonRetriableError } from "inngest";
import type { Prisma } from "@/generated/prisma/client";
import { ExecutionStatus, type NodeType } from "@/generated/prisma/enums";
import type { NodeStatusChannel } from "@/inngest/channels/node-status";
import type { inngest } from "@/inngest/client";
import prisma from "@/lib/database";
import { capJson } from "./json-cap";

export interface NodeReporter {
  /** Call inside a step callback, so a replay does not report it again. */
  loading(input: unknown): Promise<void>;
  /** Call inside a step callback, with what the node adds to the context. */
  success(output: unknown): Promise<void>;
  error(error: unknown): Promise<void>;
  /** Reports the error and returns it, ready to throw. */
  fail(message: string): Promise<NonRetriableError>;
}

/** One place that both lights the node in the editor and records its run. */
export const createNodeReporter = ({
  executionId,
  nodeId,
  nodeType,
  userId,
  channel,
  publish,
}: {
  executionId: string;
  nodeId: string;
  nodeType: NodeType;
  userId: string;
  channel: NodeStatusChannel;
  publish: typeof inngest.realtime.publish;
}): NodeReporter => {
  const record = (
    data: Omit<
      Prisma.NodeExecutionUncheckedCreateInput,
      "executionId" | "nodeId" | "nodeType"
    >,
  ) =>
    prisma.nodeExecution.upsert({
      where: { executionId_nodeId: { executionId, nodeId } },
      create: { executionId, nodeId, nodeType, ...data },
      update: data,
    });
  const status = channel({ userId }).status;

  const error = async (cause: unknown) => {
    const message = cause instanceof Error ? cause.message : String(cause);
    await Promise.all([
      publish(status, { nodeId, status: "error", error: message }),
      record({
        status: ExecutionStatus.FAILED,
        error: message,
        completedAt: new Date(),
      }),
    ]);
  };

  return {
    loading: async (input) => {
      await Promise.all([
        publish(status, { nodeId, status: "loading" }),
        record({
          status: ExecutionStatus.RUNNING,
          input: capJson(input) ?? undefined,
          startedAt: new Date(),
        }),
      ]);
    },
    success: async (output) => {
      await Promise.all([
        publish(status, { nodeId, status: "success" }),
        record({
          status: ExecutionStatus.SUCCESS,
          output: capJson(output) ?? undefined,
          completedAt: new Date(),
        }),
      ]);
    },
    error,
    fail: async (message) => {
      const failure = new NonRetriableError(message);
      await error(failure);
      return failure;
    },
  };
};
