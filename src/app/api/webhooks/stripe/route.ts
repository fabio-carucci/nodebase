import { type NextRequest, NextResponse } from "next/server";
import { startWebhookRun } from "@/features/plans/server/start-webhook-run";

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

    return await startWebhookRun(workflowId, async () => {
      const body = await request.json();

      return {
        stripe: {
          eventId: body.id,
          eventType: body.type,
          timestamp: body.created,
          livemode: body.livemode,
          raw: body?.data.object,
        },
      };
    });
  } catch (error) {
    console.error("Stripe Webhook error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process Stripe event" },
      { status: 500 },
    );
  }
}
