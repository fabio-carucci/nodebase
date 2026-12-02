import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";
import Handlebars from "handlebars";
import { NonRetriableError } from "inngest";
import type { NodeExecutor } from "@/features/executions/types";
import { openaiChannel } from "@/inngest/channels/openai";
import { AVAILABLE_MODELS } from "./models";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const safeString = new Handlebars.SafeString(jsonString);

  return safeString;
});

type OpenaiData = {
  variableName?: string;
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
  await publish(openaiChannel({ userId }).status, {
    nodeId,
    status: "loading",
  });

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

  // TODO: throw if credential is missing

  const systemPrompt = data.systemPrompt
    ? Handlebars.compile(data.systemPrompt)(context)
    : "You are a helpful assistant.";

  const userPrompt = Handlebars.compile(data.userPrompt)(context);

  // TODO: Fetch credential that user selected
  const credentialValue = process.env.OPENAI_API_KEY;

  const openai = createOpenAI({ apiKey: credentialValue });

  try {
    const { text } = await step.ai.wrap(
      "openai-generate-text",
      async (input: { instructions: string; prompt: string }) => {
        const result = await generateText({
          model: openai(data.model || AVAILABLE_MODELS[0]),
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

    await publish(openaiChannel({ userId }).status, {
      nodeId,
      status: "success",
    });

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
