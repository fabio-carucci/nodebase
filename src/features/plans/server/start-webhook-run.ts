import "server-only";
import { TRPCError } from "@trpc/server";
import { NextResponse } from "next/server";
import { startExecution } from "@/features/executions/server/start-execution";
import type { NodeType } from "@/generated/prisma/enums";
import prisma from "@/lib/database";

export type WebhookWorkflow = {
  id: string;
  user: { id: string; isAnonymous: boolean | null };
  webhookSecret: string | null;
  nodes: { type: NodeType; credentialId: string | null }[];
};

// The id comes straight from the query string of an unauthenticated request.
const safeId = (id: string) => JSON.stringify(id).slice(0, 64);

/**
 * Starts a webhook-triggered run and answers the webhook caller. The caller is
 * not authenticated, so the body never says why a run was refused (that would
 * reveal the owner's plan); the reason is logged. Status codes still tell an
 * unknown workflow (404) from a failed verification (401), a refused (403) or
 * a busy (429) run.
 *
 * `readPayload` verifies the request against the workflow and returns the
 * run's initial data, or null to refuse it. It runs before any plan check, so
 * only a caller holding the secret learns more than 401.
 */
export const startWebhookRun = async (
  workflowId: string,
  readPayload: (
    workflow: WebhookWorkflow,
  ) => Promise<Record<string, unknown> | null>,
) => {
  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId },
    select: {
      id: true,
      webhookSecret: true,
      user: { select: { id: true, isAnonymous: true } },
      nodes: { select: { type: true, credentialId: true } },
    },
  });

  if (!workflow) {
    console.warn("webhook.unknown_workflow", {
      workflowId: safeId(workflowId),
    });
    return NextResponse.json({ success: false }, { status: 404 });
  }

  const initialData = await readPayload(workflow);
  if (!initialData) {
    console.warn("webhook.unauthorized", { workflowId: safeId(workflowId) });
    return NextResponse.json({ success: false }, { status: 401 });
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
