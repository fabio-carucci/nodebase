import "server-only";
import { TRPCError } from "@trpc/server";
import { NextResponse } from "next/server";
import { startExecution } from "@/features/executions/server/start-execution";
import prisma from "@/lib/database";

/** Starts a webhook-triggered run and answers the webhook caller. */
export const startWebhookRun = async (
  workflowId: string,
  initialData: Record<string, unknown>,
) => {
  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId },
    select: { user: { select: { id: true } } },
  });

  if (!workflow) {
    return NextResponse.json(
      { success: false, error: "Workflow not found" },
      { status: 404 },
    );
  }

  try {
    await startExecution(
      workflow.user,
      { via: "webhook", workflowId },
      initialData,
    );
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    if (error instanceof TRPCError && error.code === "FORBIDDEN") {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 403 },
      );
    }
    if (error instanceof TRPCError && error.code === "TOO_MANY_REQUESTS") {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 429 },
      );
    }
    throw error;
  }
};
