import "server-only";
import { ExecutionStatus } from "@/generated/prisma/enums";
import prisma from "@/lib/database";
import { redactSecrets } from "../lib/redact-secrets";

/** Marks a run failed; the message and stack can carry request URLs, so they are masked. */
export const failExecution = async (inngestEventId: string, error: Error) => {
  await prisma.execution.updateMany({
    where: { inngestEventId },
    data: {
      status: ExecutionStatus.FAILED,
      error: redactSecrets(error.message) as string,
      errorStack: error.stack ? (redactSecrets(error.stack) as string) : null,
      completedAt: new Date(),
    },
  });
};
