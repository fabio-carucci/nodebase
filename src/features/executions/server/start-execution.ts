import "server-only";
import { createId } from "@paralleldrive/cuid2";
import { TRPCError } from "@trpc/server";
import { getPlan, type PlanUser } from "@/features/plans/server/get-plan";
import { assertCanExecute } from "@/features/plans/server/usage";
import { ExecutionStatus, ExecutionTrigger } from "@/generated/prisma/enums";
import { inngest } from "@/inngest/client";
import prisma from "@/lib/database";

/**
 * The only way to start a workflow run. The limits are checked and the run is
 * recorded in one transaction holding a per-user lock: checked first and
 * recorded later by Inngest, parallel requests would all pass the same count.
 * A second start while the lock is held is refused at once rather than queued,
 * so a burst cannot exhaust the connection pool. The global cap is counted
 * without a lock and can overshoot slightly under concurrency.
 */
export const startExecution = async (
  user: PlanUser,
  { via, workflowId }: { via: "manual" | "webhook"; workflowId: string },
  initialData?: Record<string, unknown>,
) => {
  const inngestEventId = createId();
  const trigger =
    via === "webhook" ? ExecutionTrigger.WEBHOOK : ExecutionTrigger.MANUAL;

  const plan = await getPlan(user);

  await prisma.$transaction(async (tx) => {
    const [{ locked }] = await tx.$queryRaw<{ locked: boolean }[]>`
      SELECT pg_try_advisory_xact_lock(hashtext(${user.id})) AS locked`;
    if (!locked) {
      throw new TRPCError({
        code: "TOO_MANY_REQUESTS",
        message: "Another run is starting. Try again in a moment.",
      });
    }

    await assertCanExecute(user, { via, workflowId }, tx, plan);
    await tx.execution.create({
      data: { workflowId, userId: user.id, inngestEventId, trigger },
    });
  });

  try {
    await inngest.send({
      id: inngestEventId,
      name: "workflows/execute.workflow",
      data: { workflowId, userId: user.id, trigger, initialData },
    });
  } catch (error) {
    await prisma.execution.update({
      where: { inngestEventId },
      data: {
        status: ExecutionStatus.FAILED,
        error: "Could not start the run",
        completedAt: new Date(),
      },
    });
    throw error;
  }

  return inngestEventId;
};
