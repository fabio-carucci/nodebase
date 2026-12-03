import "server-only";
import { createId } from "@paralleldrive/cuid2";
import { AVAILABLE_MODELS as GEMINI_MODELS } from "@/features/executions/components/gemini/models";
import type { Prisma } from "@/generated/prisma/client";
import { NodeType } from "@/generated/prisma/enums";
import prisma from "@/lib/database";

type SampleNode = { type: NodeType; data: Prisma.InputJsonObject };

const fetchTodo: SampleNode = {
  type: NodeType.HTTP_REQUEST,
  data: {
    variableName: "todo",
    endpoint: "https://jsonplaceholder.typicode.com/todos/1",
    method: "GET",
  },
};

const SAMPLES: { name: string; nodes: SampleNode[] }[] = [
  {
    name: "Hello Nodebase",
    nodes: [{ type: NodeType.MANUAL_TRIGGER, data: {} }, fetchTodo],
  },
  {
    name: "AI Summary",
    nodes: [
      { type: NodeType.MANUAL_TRIGGER, data: {} },
      fetchTodo,
      {
        // Gemini because a free key comes from Google AI Studio; no credential
        // on purpose, so the first run shows how to add one.
        type: NodeType.GEMINI,
        data: {
          variableName: "summary",
          model: GEMINI_MODELS[0],
          userPrompt:
            "Summarize this to-do in one sentence: {{json todo.httpResponse.data}}",
        },
      },
    ],
  },
];

export const createSampleWorkflows = async (userId: string) => {
  await prisma.$transaction(async (tx) => {
    for (const sample of SAMPLES) {
      const workflow = await tx.workflow.create({
        data: { name: sample.name, userId, isSample: true },
      });
      const ids = sample.nodes.map(() => createId());

      await tx.node.createMany({
        data: sample.nodes.map((node, index) => ({
          id: ids[index],
          workflowId: workflow.id,
          name: node.type,
          type: node.type,
          position: { x: index * 300, y: 0 },
          data: node.data,
        })),
      });

      await tx.connection.createMany({
        data: ids.slice(1).map((toNodeId, index) => ({
          workflowId: workflow.id,
          fromNodeId: ids[index],
          toNodeId,
          fromOutput: "source-1",
          toInput: "target-1",
        })),
      });
    }
  });
};
