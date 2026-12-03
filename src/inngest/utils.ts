import { NonRetriableError } from "inngest";
import toposort from "toposort";
import type { Connection, Node } from "@/generated/prisma/client";

export const topologicalSort = (nodes: Node[], connections: Connection[]) => {
  if (connections.length === 0) return nodes;

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  for (const conn of connections) {
    for (const id of [conn.fromNodeId, conn.toNodeId]) {
      if (!nodeMap.has(id)) {
        throw new Error(`Node with ID ${id} not found in input nodes`);
      }
    }
  }

  const edges: [string, string][] = connections.map((conn) => [
    conn.fromNodeId,
    conn.toNodeId,
  ]);

  let sortedNodesIds: string[];
  try {
    // toposort.array keeps nodes without connections; self-edges would be
    // reported as cycles.
    sortedNodesIds = toposort.array([...nodeMap.keys()], edges);
  } catch (error) {
    if (error instanceof Error && error.message.includes("Cyclic")) {
      throw new NonRetriableError("Workflow contains a cycle");
    }
    throw error;
  }

  return sortedNodesIds.map((id) => nodeMap.get(id) as Node);
};
