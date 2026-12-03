import { type NextRequest, NextResponse } from "next/server";
import { startWebhookRun } from "@/features/plans/server/start-webhook-run";
import { WEBHOOK_SECRET_HEADER } from "@/features/triggers/constants";
import { secretsMatch } from "@/features/triggers/server/webhook-secret";
import { NodeType } from "@/generated/prisma/enums";
import { decrypt } from "@/lib/encryption";

export async function POST(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const workflowId = url.searchParams.get("workflowId");

    if (!workflowId) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required query parameter: workflowId",
        },
        { status: 400 },
      );
    }

    return await startWebhookRun(workflowId, async (workflow) => {
      if (
        !workflow.nodes.some(
          (node) => node.type === NodeType.GOOGLE_FORM_TRIGGER,
        ) ||
        !workflow.webhookSecret ||
        !secretsMatch(
          request.headers.get(WEBHOOK_SECRET_HEADER),
          decrypt(workflow.webhookSecret),
        )
      ) {
        return null;
      }

      const body = await request.json();

      return {
        data: {
          googleForm: {
            formId: body.formId,
            formTitle: body.formTitle,
            responseId: body.responseId,
            timestamp: body.timestamp,
            respondentEmail: body.respondentEmail,
            responses: body.responses,
            raw: body,
          },
        },
      };
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ success: false }, { status: 400 });
    }
    console.error("Google Form Webhook error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process Google Form submission" },
      { status: 500 },
    );
  }
}
