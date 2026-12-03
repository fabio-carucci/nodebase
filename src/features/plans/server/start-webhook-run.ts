import "server-only";
import { TRPCError } from "@trpc/server";
import { NextResponse } from "next/server";
import { startExecution } from "@/features/executions/server/start-execution";
import prisma from "@/lib/database";

// The id comes straight from the query string of an unauthenticated request.
const safeId = (id: string) => JSON.stringify(id).slice(0, 64);

/**
 * Starts a webhook-triggered run and answers the webhook caller. The caller is
 * not authenticated, so the body never says why a run was refused (that would
 * reveal the owner's plan); the reason is logged. Status codes still tell an
 * unknown workflow (404) from a refused (403) or busy (429) run.
 */
export const startWebhookRun = async (
  workflowId: string,
  initialData: Record<string, unknown>,
) => {
  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId },
    select: { user: { select: { id: true, isAnonymous: true } } },
  });

  if (!workflow) {
    console.warn("webhook.unknown_workflow", {
      workflowId: safeId(workflowId),
    });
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
      console.warn("webhook.run_refused", {
        workflowId: safeId(workflowId),
        reason: error.message,
      });
      return NextResponse.json(
        { success: false },
        { status: error.code === "FORBIDDEN" ? 403 : 429 },
      );
    }
    throw error;
  }
};
