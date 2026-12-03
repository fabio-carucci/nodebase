import { describe, expect, it, vi } from "vitest";
import { createSampleWorkflows } from "./sample-workflows";

vi.mock("server-only", () => ({}));

type Created = { data: Record<string, unknown> };
const workflows: Created[] = [];
const nodes: { data: Record<string, unknown>[] }[] = [];
const connections: { data: Record<string, unknown>[] }[] = [];
const tx = {
  workflow: {
    create: (args: Created) => {
      workflows.push(args);
      return Promise.resolve({ id: `w${workflows.length}` });
    },
  },
  node: {
    createMany: (args: { data: Record<string, unknown>[] }) => {
      nodes.push(args);
      return Promise.resolve({});
    },
  },
  connection: {
    createMany: (args: { data: Record<string, unknown>[] }) => {
      connections.push(args);
      return Promise.resolve({});
    },
  },
};
vi.mock("@/lib/database", () => ({
  default: { $transaction: (fn: (t: typeof tx) => unknown) => fn(tx) },
}));

describe("createSampleWorkflows", () => {
  it("creates Hello Nodebase and AI Summary as sample workflows", async () => {
    await createSampleWorkflows("u1");

    expect(workflows.map((w) => w.data)).toEqual([
      { name: "Hello Nodebase", userId: "u1", isSample: true },
      { name: "AI Summary", userId: "u1", isSample: true },
    ]);
    expect(nodes.map((n) => n.data.map((node) => node.type))).toEqual([
      ["MANUAL_TRIGGER", "HTTP_REQUEST"],
      ["MANUAL_TRIGGER", "HTTP_REQUEST", "GEMINI"],
    ]);
    expect(connections.map((c) => c.data.length)).toEqual([1, 2]);
    for (const { data } of connections) {
      for (const edge of data) {
        expect(edge).toMatchObject({
          fromOutput: "source-1",
          toInput: "target-1",
        });
      }
    }
    const gemini = nodes[1].data[2];
    expect(gemini.data).toMatchObject({ variableName: "summary" });
    expect(gemini.data).not.toHaveProperty("credentialId");
  });
});
