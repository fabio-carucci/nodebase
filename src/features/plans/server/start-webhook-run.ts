import "server-only";
import { TRPCError } from "@trpc/server";
import { NextResponse } from "next/server";
import {
  DuplicateRunError,
  startExecution,
} from "@/features/executions/server/start-execution";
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
 * run's initial data (with an `eventKey` when the sender may redeliver the
 * same event), or null to refuse it. It runs before any plan check, so
 * only a caller holding the secret learns more than 401.
 */
export const startWebhookRun = async (
  workflowId: string,
  readPayload: (
    workflow: WebhookWorkflow,
  ) => Promise<{ data: Record<string, unknown>; eventKey?: string } | null>,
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

  const payload = await readPayload(workflow);
  if (!payload) {
    console.warn("webhook.unauthorized", { workflowId: safeId(workflowId) });
    return NextResponse.json({ success: false }, { status: 401 });
  }

  try {
    await startExecution(
      workflow.user,
      { via: "webhook", workflowId, eventKey: payload.eventKey },
      payload.data,
    );
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    // Already handled: a 2xx stops the sender from delivering it again.
    if (error instanceof DuplicateRunError) {
      return NextResponse.json({ success: true }, { status: 200 });
    }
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
