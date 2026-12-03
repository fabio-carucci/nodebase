import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText } from "ai";
import Handlebars from "handlebars";
import { getCredentialValue } from "@/features/credentials/server/get-credential-value";
import { toNonRetriableIfFinal } from "@/features/executions/lib/ai-errors";
import { aiTelemetry } from "@/features/executions/lib/ai-telemetry";
import type { NodeExecutor } from "@/features/executions/types";
import { CredentialType } from "@/generated/prisma/enums";
import { type AVAILABLE_MODELS, resolveModel } from "./models";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const safeString = new Handlebars.SafeString(jsonString);

  return safeString;
});

type GeminiData = {
  variableName?: string;
  credentialId?: string;
  model?: (typeof AVAILABLE_MODELS)[number];
  systemPrompt?: string;
  userPrompt?: string;
};

export const geminiExecutor: NodeExecutor<GeminiData> = async ({
  data,
  userId,
  context,
  step,
  report,
}) => {
  if (!data.variableName) {
    throw await report.fail("Gemini Node: Variable name is missing");
  }

  if (!data.userPrompt) {
    throw await report.fail("Gemini Node: User prompt is missing");
  }

  if (!data.credentialId) {
    throw await report.fail(
      "Gemini Node: select a credential to run this node",
    );
  }

  const { credentialId, variableName } = data;

  const systemPrompt = data.systemPrompt
    ? Handlebars.compile(data.systemPrompt)(context)
    : "You are a helpful assistant.";

  const userPrompt = Handlebars.compile(data.userPrompt)(context);

  try {
    const { text } = await step.ai.wrap(
      "gemini-generate-text",
      async (input: { instructions: string; prompt: string }) => {
        await report.loading(context);
        const apiKey = await getCredentialValue({
          credentialId,
          userId,
          type: CredentialType.GEMINI,
        });
        const google = createGoogleGenerativeAI({ apiKey });
        try {
          const result = await generateText({
            model: google(resolveModel(data.model)),
            ...input,
            telemetry: aiTelemetry("gemini-node"),
          });
          await report.success({ [variableName]: { text: result.text } });
          return { text: result.text };
        } catch (error) {
          throw toNonRetriableIfFinal(error);
        }
      },
      { instructions: systemPrompt, prompt: userPrompt },
    );

    return {
      ...context,
      [variableName]: { text },
    };
  } catch (error) {
    await report.error(error);
    throw error;
  }
};
