import { googleFormTriggerExecutor } from "@/features/triggers/components/google-form-trigger/executor";
import { manualTriggerExecutor } from "@/features/triggers/components/manual-trigger/executor";
import { stripeTriggerExecutor } from "@/features/triggers/components/stripe-trigger/executor";
import { NodeType } from "@/generated/prisma/enums";
import { anthropicChannel } from "@/inngest/channels/anthropic";
import { geminiChannel } from "@/inngest/channels/gemini";
import { googleFormTriggerChannel } from "@/inngest/channels/google-form-trigger";
import { httpRequestChannel } from "@/inngest/channels/http-request";
import { manualTriggerChannel } from "@/inngest/channels/manual-trigger";
import type { NodeStatusChannel } from "@/inngest/channels/node-status";
import { openaiChannel } from "@/inngest/channels/openai";
import { stripeTriggerChannel } from "@/inngest/channels/stripe-trigger";
import { anthropicExecutor } from "../components/anthropic/executor";
import { geminiExecutor } from "../components/gemini/executor";
import { httpRequestExecutor } from "../components/http-request/executor";
import { openaiExecutor } from "../components/openai/executor";
import type { NodeExecutor } from "../types";

type RegistryEntry = { execute: NodeExecutor; channel: NodeStatusChannel };

export const executorRegistry: Record<NodeType, RegistryEntry> = {
  [NodeType.INITIAL]: {
    execute: manualTriggerExecutor,
    channel: manualTriggerChannel,
  },
  [NodeType.MANUAL_TRIGGER]: {
    execute: manualTriggerExecutor,
    channel: manualTriggerChannel,
  },
  [NodeType.HTTP_REQUEST]: {
    execute: httpRequestExecutor,
    channel: httpRequestChannel,
  },
  [NodeType.GOOGLE_FORM_TRIGGER]: {
    execute: googleFormTriggerExecutor,
    channel: googleFormTriggerChannel,
  },
  [NodeType.STRIPE_TRIGGER]: {
    execute: stripeTriggerExecutor,
    channel: stripeTriggerChannel,
  },
  [NodeType.GEMINI]: { execute: geminiExecutor, channel: geminiChannel },
  [NodeType.ANTHROPIC]: {
    execute: anthropicExecutor,
    channel: anthropicChannel,
  },
  [NodeType.OPENAI]: { execute: openaiExecutor, channel: openaiChannel },
};

export const getExecutor = (type: NodeType): RegistryEntry => {
  const entry = executorRegistry[type];

  if (!entry) throw new Error(`Executor for type ${type} not found`);

  return entry;
};
