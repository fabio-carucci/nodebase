import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText } from "ai";
import Handlebars from "handlebars";
import { NonRetriableError } from "inngest";
import type { NodeExecutor } from "@/features/executions/types";
import { geminiChannel } from "@/inngest/channels/gemini";
import { AVAILABLE_MODELS } from "./models";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const safeString = new Handlebars.SafeString(jsonString);

  return safeString;
});

type GeminiData = {
  variableName?: string;
  model?: (typeof AVAILABLE_MODELS)[number];
  systemPrompt?: string;
  userPrompt?: string;
};

export const geminiExecutor: NodeExecutor<GeminiData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  await publish(geminiChannel({ userId }).status, {
    nodeId,
    status: "loading",
  });

  if (!data.variableName) {
    await publish(geminiChannel({ userId }).status, {
      nodeId,
      status: "error",
    });
    throw new NonRetriableError("Gemini Node: Variable name is missing");
  }

  if (!data.userPrompt) {
    await publish(geminiChannel({ userId }).status, {
      nodeId,
      status: "error",
    });
    throw new NonRetriableError("Gemini Node: User prompt is missing");
  }

  // TODO: throw if credential is missing

  const systemPrompt = data.systemPrompt
    ? Handlebars.compile(data.systemPrompt)(context)
    : "You are a helpful assistant.";

  const userPrompt = Handlebars.compile(data.userPrompt)(context);

  // TODO: Fetch credential that user selected
  const credentialValue = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  const google = createGoogleGenerativeAI({ apiKey: credentialValue });

  try {
    const { text } = await step.ai.wrap(
      "gemini-generate-text",
      async (input: { instructions: string; prompt: string }) => {
        const result = await generateText({
          model: google(data.model || AVAILABLE_MODELS[0]),
          ...input,
          telemetry: {
            isEnabled: true,
            recordInputs: true,
            recordOutputs: true,
          },
        });
        return { text: result.text };
      },
      { instructions: systemPrompt, prompt: userPrompt },
    );

    await publish(geminiChannel({ userId }).status, {
      nodeId,
      status: "success",
    });

    return {
      ...context,
      [data.variableName]: { text },
    };
  } catch (error) {
    await publish(geminiChannel({ userId }).status, {
      nodeId,
      status: "error",
    });
    throw error;
  }
};
