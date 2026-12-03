import "server-only";
import { TRPCError } from "@trpc/server";
import { NextResponse } from "next/server";
import { startExecution } from "@/features/executions/server/start-execution";
import prisma from "@/lib/database";

/**
 * Starts a webhook-triggered run and answers the webhook caller. The caller is
 * not authenticated, so the body never says why a run was refused (that would
 * reveal the owner's plan or which workflow ids exist); the reason is logged.
 */
export const startWebhookRun = async (
  workflowId: string,
  initialData: Record<string, unknown>,
) => {
  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId },
    select: { user: { select: { id: true } } },
  });

  if (!workflow) {
    console.warn(`Webhook for unknown workflow ${workflowId}`);
    return NextResponse.json({ success: false }, { status: 404 });
  }

  try {
    await startExecution(
      workflow.user,
      { via: "webhook", workflowId },
      initialData,
    );
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    if (
      error instanceof TRPCError &&
      (error.code === "FORBIDDEN" || error.code === "TOO_MANY_REQUESTS")
    ) {
      console.warn(`Webhook run refused for ${workflowId}: ${error.message}`);
      return NextResponse.json(
        { success: false },
        { status: error.code === "FORBIDDEN" ? 403 : 429 },
      );
    }
    throw error;
  }
};
