import "server-only";
import { createHash } from "node:crypto";
import { createId } from "@paralleldrive/cuid2";
import { getPlan, type PlanUser } from "@/features/plans/server/get-plan";
import { assertCanExecute } from "@/features/plans/server/usage";
import {
  LOCKED_TRANSACTION,
  lockUser,
} from "@/features/plans/server/user-lock";
import { Prisma } from "@/generated/prisma/client";
import { ExecutionStatus, ExecutionTrigger } from "@/generated/prisma/enums";
import { inngest } from "@/inngest/client";
import prisma from "@/lib/database";

// The pg driver adapter reports the constraint name under
// meta.driverAdapterError, not meta.target.
const isEventIdConflict = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2002" &&
  JSON.stringify(error.meta ?? {}).includes("inngestEventId");

export class DuplicateRunError extends Error {
  constructor(readonly inngestEventId: string) {
    super("This event already started a run");
    this.name = "DuplicateRunError";
  }
}

/**
 * The only way to start a workflow run. The limits are checked and the run is
 * recorded in one transaction holding the user's lock: checked first and
 * recorded later by Inngest, parallel requests would all pass the same count.
 * Manual runs refuse at once while the lock is held; webhook runs wait for it,
 * since Google Forms does not retry. The global cap is counted without a lock
 * and can overshoot slightly under concurrency.
 *
 * `eventKey` identifies a webhook event its sender may deliver more than once
 * (Stripe retries until it gets a 2xx): the run id derives from it, and the
 * unique id makes a second delivery throw `DuplicateRunError` instead of
 * starting another run.
 */
export const startExecution = async (
  user: PlanUser,
  {
    via,
    workflowId,
    eventKey,
  }: { via: "manual" | "webhook"; workflowId: string; eventKey?: string },
  initialData?: Record<string, unknown>,
) => {
  const inngestEventId = eventKey
    ? `${workflowId}-${createHash("sha256").update(eventKey).digest("hex").slice(0, 32)}`
    : createId();
  const trigger =
    via === "webhook" ? ExecutionTrigger.WEBHOOK : ExecutionTrigger.MANUAL;

  const plan = await getPlan(user);

  await prisma.$transaction(async (tx) => {
    await lockUser(tx, user.id, via === "webhook" ? "wait" : "try");
    await assertCanExecute(user, { via, workflowId }, tx, plan);
    await tx.execution
      .create({
        data: { workflowId, userId: user.id, inngestEventId, trigger },
      })
      .catch((error: unknown) => {
        if (isEventIdConflict(error)) {
          throw new DuplicateRunError(inngestEventId);
        }
        throw error;
      });
  }, LOCKED_TRANSACTION);

  try {
    await inngest.send({
      id: inngestEventId,
      name: "workflows/execute.workflow",
      data: { workflowId, userId: user.id, trigger, initialData },
    });
  } catch (error) {
    // A keyed run that never reached Inngest must not block the sender's
    // retry, which would otherwise be answered as a duplicate.
    if (eventKey) {
      await prisma.execution.delete({ where: { inngestEventId } });
      throw error;
    }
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
