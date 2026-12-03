import { NonRetriableError } from "inngest";
import { describe, expect, it } from "vitest";
import type { Connection, Node } from "@/generated/prisma/client";
import { topologicalSort } from "./utils";

const node = (id: string) => ({ id }) as Node;
const edge = (from: string, to: string) =>
  ({ fromNodeId: from, toNodeId: to }) as Connection;
const ids = (nodes: Node[]) => nodes.map((n) => n.id);

describe("topologicalSort", () => {
  it("orders a chain whatever the input order", () => {
    const sorted = topologicalSort(
      [node("c"), node("a"), node("b")],
      [edge("b", "c"), edge("a", "b")],
    );
    expect(ids(sorted)).toEqual(["a", "b", "c"]);
  });

  it("keeps an isolated node, once", () => {
    const sorted = topologicalSort(
      [node("a"), node("b"), node("d")],
      [edge("a", "b")],
    );
    expect(ids(sorted).sort()).toEqual(["a", "b", "d"]);
  });

  it("returns the nodes as given when nothing is connected", () => {
    expect(ids(topologicalSort([node("x"), node("y")], []))).toEqual([
      "x",
      "y",
    ]);
  });

  it("fails a cycle without retrying", () => {
    const run = () =>
      topologicalSort([node("a"), node("b")], [edge("a", "b"), edge("b", "a")]);
    expect(run).toThrow(NonRetriableError);
    expect(run).toThrow("Workflow contains a cycle");
  });

  it("fails a connection to a node that does not exist", () => {
    expect(() => topologicalSort([node("a")], [edge("a", "x")])).toThrow(
      "Node with ID x not found in input nodes",
    );
  });
});
