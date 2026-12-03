import "server-only";
import { ExecutionStatus } from "@/generated/prisma/enums";
import prisma from "@/lib/database";

const START_GRACE_MS = 15 * 60 * 1000;

/**
 * startExecution records a run before Inngest picks it up. A run cancelled
 * before its first step, or an event Inngest never turned into a run, would
 * otherwise stay "running" forever: no run id ties it to a later event.
 */
export const failUnstartedExecutions = async (now = new Date()) => {
  const { count } = await prisma.execution.updateMany({
    where: {
      status: ExecutionStatus.RUNNING,
      inngestRunId: null,
      startedAt: { lt: new Date(now.getTime() - START_GRACE_MS) },
    },
    data: {
      status: ExecutionStatus.FAILED,
      error: "The run did not start. Try again.",
      completedAt: now,
    },
  });
  return count;
};
