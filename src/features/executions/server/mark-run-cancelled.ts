import "server-only";
import { ExecutionStatus } from "@/generated/prisma/enums";
import prisma from "@/lib/database";

export const markRunCancelled = async (runId: unknown) => {
  // An undefined value in a Prisma `where` drops that filter, so a missing run
  // id would mark every running execution as cancelled.
  if (typeof runId !== "string" || !runId) return;

  await prisma.execution.updateMany({
    where: { inngestRunId: runId, status: ExecutionStatus.RUNNING },
    data: {
      status: ExecutionStatus.FAILED,
      error: "Run cancelled",
      completedAt: new Date(),
    },
  });
};
