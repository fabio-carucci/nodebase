import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";
import Handlebars from "handlebars";
import { NonRetriableError } from "inngest";
import { getCredentialValue } from "@/features/credentials/server/get-credential-value";
import { toNonRetriableIfFinal } from "@/features/executions/lib/ai-errors";
import { aiTelemetry } from "@/features/executions/lib/ai-telemetry";
import type { NodeExecutor } from "@/features/executions/types";
import { CredentialType } from "@/generated/prisma/enums";
import { openaiChannel } from "@/inngest/channels/openai";
import { AVAILABLE_MODELS } from "./models";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const safeString = new Handlebars.SafeString(jsonString);

  return safeString;
});

type OpenaiData = {
  variableName?: string;
  credentialId?: string;
  model?: (typeof AVAILABLE_MODELS)[number];
  systemPrompt?: string;
  userPrompt?: string;
};

export const openaiExecutor: NodeExecutor<OpenaiData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  if (!data.variableName) {
    await publish(openaiChannel({ userId }).status, {
      nodeId,
      status: "error",
    });
    throw new NonRetriableError("OpenAI Node: Variable name is missing");
  }

  if (!data.userPrompt) {
    await publish(openaiChannel({ userId }).status, {
      nodeId,
      status: "error",
    });
    throw new NonRetriableError("OpenAI Node: User prompt is missing");
  }

  if (!data.credentialId) {
    await publish(openaiChannel({ userId }).status, {
      nodeId,
      status: "error",
    });
    throw new NonRetriableError(
      "OpenAI Node: select a credential to run this node",
    );
  }

  const { credentialId } = data;

  const systemPrompt = data.systemPrompt
    ? Handlebars.compile(data.systemPrompt)(context)
    : "You are a helpful assistant.";

  const userPrompt = Handlebars.compile(data.userPrompt)(context);

  try {
    const { text } = await step.ai.wrap(
      "openai-generate-text",
      async (input: { instructions: string; prompt: string }) => {
        await publish(openaiChannel({ userId }).status, {
          nodeId,
          status: "loading",
        });
        const apiKey = await getCredentialValue({
          credentialId,
          userId,
          type: CredentialType.OPENAI,
        });
        const openai = createOpenAI({ apiKey });
        try {
          const result = await generateText({
            model: openai(data.model || AVAILABLE_MODELS[0]),
            ...input,
            telemetry: aiTelemetry("openai-node"),
          });
          await publish(openaiChannel({ userId }).status, {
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
    await publish(openaiChannel({ userId }).status, {
      nodeId,
      status: "error",
    });
    throw error;
  }
};
