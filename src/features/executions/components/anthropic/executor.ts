import { createAnthropic } from "@ai-sdk/anthropic";
import { generateText } from "ai";
import Handlebars from "handlebars";
import { NonRetriableError } from "inngest";
import { getCredentialValue } from "@/features/credentials/server/get-credential-value";
import { toNonRetriableIfFinal } from "@/features/executions/lib/ai-errors";
import { aiTelemetry } from "@/features/executions/lib/ai-telemetry";
import type { NodeExecutor } from "@/features/executions/types";
import { CredentialType } from "@/generated/prisma/enums";
import { anthropicChannel } from "@/inngest/channels/anthropic";
import { AVAILABLE_MODELS } from "./models";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const safeString = new Handlebars.SafeString(jsonString);

  return safeString;
});

type AnthropicData = {
  variableName?: string;
  credentialId?: string;
  model?: (typeof AVAILABLE_MODELS)[number];
  systemPrompt?: string;
  userPrompt?: string;
};

export const anthropicExecutor: NodeExecutor<AnthropicData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  if (!data.variableName) {
    await publish(anthropicChannel({ userId }).status, {
      nodeId,
      status: "error",
    });
    throw new NonRetriableError("Anthropic Node: Variable name is missing");
  }

  if (!data.userPrompt) {
    await publish(anthropicChannel({ userId }).status, {
      nodeId,
      status: "error",
    });
    throw new NonRetriableError("Anthropic Node: User prompt is missing");
  }

  if (!data.credentialId) {
    await publish(anthropicChannel({ userId }).status, {
      nodeId,
      status: "error",
    });
    throw new NonRetriableError(
      "Anthropic Node: select a credential to run this node",
    );
  }

  const { credentialId } = data;

  const systemPrompt = data.systemPrompt
    ? Handlebars.compile(data.systemPrompt)(context)
    : "You are a helpful assistant.";

  const userPrompt = Handlebars.compile(data.userPrompt)(context);

  try {
    const { text } = await step.ai.wrap(
      "anthropic-generate-text",
      async (input: { instructions: string; prompt: string }) => {
        await publish(anthropicChannel({ userId }).status, {
          nodeId,
          status: "loading",
        });
        const apiKey = await getCredentialValue({
          credentialId,
          userId,
          type: CredentialType.ANTHROPIC,
        });
        const anthropic = createAnthropic({ apiKey });
        try {
          const result = await generateText({
            model: anthropic(data.model || AVAILABLE_MODELS[0]),
            ...input,
            telemetry: aiTelemetry("anthropic-node"),
          });
          await publish(anthropicChannel({ userId }).status, {
            nodeId,
            status: "success",
          });
          return { text: result.text };
        } catch (error) {
          throw toNonRetriableIfFinal(error);
        }
      },
      { instructions: systemPrompt, prompt: userPrompt },
    );

    return {
      ...context,
      [data.variableName]: { text },
    };
  } catch (error) {
    await publish(anthropicChannel({ userId }).status, {
      nodeId,
      status: "error",
    });
    throw error;
  }
};
