import { NonRetriableError } from "inngest";
import { deleteInactiveGuests } from "@/features/auth/server/inactive-guests";
import { getExecutor } from "@/features/executions/lib/executor-registry";
import { capJson } from "@/features/executions/lib/json-cap";
import { createNodeReporter } from "@/features/executions/lib/node-reporter";
import { stopIfRunGone } from "@/features/executions/lib/stop-if-run-gone";
import { failExecution } from "@/features/executions/server/fail-execution";
import { failUnstartedExecutions } from "@/features/executions/server/fail-unstarted-executions";
import { markRunCancelled } from "@/features/executions/server/mark-run-cancelled";
import { Prisma } from "@/generated/prisma/client";
import {
  ExecutionStatus,
  ExecutionTrigger,
  type NodeType,
} from "@/generated/prisma/enums";
import prisma from "@/lib/database";
import { inngest } from "./client";
import { topologicalSort } from "./utils";

export const executeWorkflow = inngest.createFunction(
  {
    id: "execute-workflow",
    triggers: { event: "workflows/execute.workflow" },
    onFailure: async ({ event, error }) => {
      const inngestEventId = event.data.event.id;
      if (!inngestEventId) return;

      await failExecution(inngestEventId, error);
    },
  },
  async ({ event, step, runId }) => {
    const workflowId = event.data.workflowId;
    const inngestEventId = event.id;

    if (!workflowId) throw new NonRetriableError("Workflow ID is missing");
    if (!event.data.userId) throw new NonRetriableError("User ID is missing");
    if (!inngestEventId) throw new NonRetriableError("Event ID is missing");

    const execution = await step.run("create-execution", () =>
      prisma.execution
        .upsert({
          where: { inngestEventId },
          create: {
            workflowId,
            userId: event.data.userId,
            inngestEventId,
            inngestRunId: runId,
            trigger:
              event.data.trigger === ExecutionTrigger.WEBHOOK
                ? ExecutionTrigger.WEBHOOK
                : ExecutionTrigger.MANUAL,
          },
          // A rerun from the Inngest dashboard reuses the event id: start the
          // record over instead of keeping the previous run's outcome.
          update: {
            inngestRunId: runId,
            status: ExecutionStatus.RUNNING,
            error: null,
            errorStack: null,
            output: Prisma.DbNull,
            startedAt: new Date(),
            completedAt: null,
            nodes: { deleteMany: {} },
          },
        })
        .catch(stopIfRunGone),
    );

    const { sortedNodes, userId } = await step.run(
      "prepare-workflow",
      async () => {
        const workflow = await prisma.workflow
          .findUniqueOrThrow({
            where: {
              id: workflowId,
            },
            include: {
              nodes: true,
              connections: true,
            },
          })
          .catch(stopIfRunGone);

        return {
          sortedNodes: topologicalSort(workflow.nodes, workflow.connections),
          userId: workflow.userId,
        };
      },
    );

    // Initialize the context with any initial data from the trigger
    let context = event.data.initialData || {};

    // Execute each node
    for (const node of sortedNodes) {
      const { execute, channel } = getExecutor(node.type as NodeType);
      context = await execute({
        data: node.data as Record<string, unknown>,
        nodeId: node.id,
        userId,
        context,
        step,
        report: createNodeReporter({
          executionId: execution.id,
          nodeId: node.id,
          nodeType: node.type as NodeType,
          userId,
          channel,
          // Client-level publish: step.realtime.publish would add one step
          // per status change and spend the Inngest step quota.
          publish: inngest.realtime.publish,
        }),
      });
    }

    await step.run("complete-execution", () =>
      prisma.execution
        .update({
          where: { inngestEventId },
          data: {
            status: ExecutionStatus.SUCCESS,
            output: capJson(context) ?? undefined,
            completedAt: new Date(),
          },
        })
        .catch(stopIfRunGone),
    );

    return { workflowId, result: context };
  },
);

// Cancelling a run does not call onFailure, and the cancellation event only
// carries the run id.
export const markCancelledExecution = inngest.createFunction(
  {
    id: "mark-cancelled-execution",
    triggers: { event: "inngest/function.cancelled" },
  },
  async ({ event }) => {
    await markRunCancelled(event.data.run_id);
  },
);

export const cleanupInactiveGuests = inngest.createFunction(
  { id: "cleanup-inactive-guests", triggers: { cron: "0 3 * * *" } },
  async ({ step }) =>
    step.run("delete-inactive-guests", async () => ({
      deleted: await deleteInactiveGuests(),
    })),
);

export const failUnstartedRuns = inngest.createFunction(
  { id: "fail-unstarted-runs", triggers: { cron: "*/15 * * * *" } },
  async ({ step }) =>
    step.run("fail-unstarted-runs", async () => ({
      failed: await failUnstartedExecutions(),
    })),
);
