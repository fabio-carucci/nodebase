import "server-only";
import { createId } from "@paralleldrive/cuid2";
import { getPlan, type PlanUser } from "@/features/plans/server/get-plan";
import { assertCanExecute } from "@/features/plans/server/usage";
import {
  LOCKED_TRANSACTION,
  lockUser,
} from "@/features/plans/server/user-lock";
import { ExecutionStatus, ExecutionTrigger } from "@/generated/prisma/enums";
import { inngest } from "@/inngest/client";
import prisma from "@/lib/database";

/**
 * The only way to start a workflow run. The limits are checked and the run is
 * recorded in one transaction holding the user's lock: checked first and
 * recorded later by Inngest, parallel requests would all pass the same count.
 * Manual runs refuse at once while the lock is held; webhook runs wait for it,
 * since Google Forms does not retry. The global cap is counted without a lock
 * and can overshoot slightly under concurrency.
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
    await lockUser(tx, user.id, via === "webhook" ? "wait" : "try");
    await assertCanExecute(user, { via, workflowId }, tx, plan);
    await tx.execution.create({
      data: { workflowId, userId: user.id, inngestEventId, trigger },
    });
  }, LOCKED_TRANSACTION);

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
