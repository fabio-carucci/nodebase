import { type NextRequest, NextResponse } from "next/server";
import { getCredentialValue } from "@/features/credentials/server/get-credential-value";
import { startWebhookRun } from "@/features/plans/server/start-webhook-run";
import { verifyStripeSignature } from "@/features/triggers/server/stripe-signature";
import { CredentialType, NodeType } from "@/generated/prisma/enums";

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

    // The signature covers the bytes as sent: read them once, before parsing.
    const payload = await request.text();

    return await startWebhookRun(workflowId, async (workflow) => {
      const credentialId = workflow.nodes.find(
        (node) => node.type === NodeType.STRIPE_TRIGGER,
      )?.credentialId;
      if (!credentialId) return null;

      const secret = await getCredentialValue({
        credentialId,
        userId: workflow.user.id,
        type: CredentialType.STRIPE,
      }).catch(() => null);
      if (
        !secret ||
        !verifyStripeSignature({
          payload,
          header: request.headers.get("stripe-signature"),
          secret,
        })
      ) {
        return null;
      }

      const body = JSON.parse(payload);

      return {
        data: {
          stripe: {
            eventId: body.id,
            eventType: body.type,
            timestamp: body.created,
            livemode: body.livemode,
            raw: body?.data.object,
          },
        },
        eventKey: typeof body.id === "string" ? body.id : undefined,
      };
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ success: false }, { status: 400 });
    }
    console.error("Stripe Webhook error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process Stripe event" },
      { status: 500 },
    );
  }
}
