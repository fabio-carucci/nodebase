import { describe, expect, it, vi } from "vitest";
import { manualTriggerExecutor } from "@/features/triggers/components/manual-trigger/executor";
import type { NodeExecutor, NodeExecutorParams } from "../types";
import { anthropicExecutor } from "./anthropic/executor";
import { httpRequestExecutor } from "./http-request/executor";

vi.mock("server-only", () => ({}));
vi.mock("@/features/credentials/server/get-credential-value", () => ({
  getCredentialValue: async () => "sk-user",
}));

// A replayed step returns its saved result without running the callback again.
const replayedStep = (saved: unknown) => ({
  run: async () => saved,
  ai: { wrap: async () => saved },
});

const freshStep = () => ({
  run: async (_id: string, fn: () => unknown) => fn(),
  ai: {
    wrap: async (
      _id: string,
      fn: (input: unknown) => unknown,
      input: unknown,
    ) => fn(input),
  },
});

const run = async (
  executor: NodeExecutor<never>,
  step: unknown,
  data: Record<string, unknown> = {},
) => {
  const publish = vi.fn();
  await executor({
    data,
    nodeId: "n1",
    userId: "u1",
    context: {},
    step,
    publish,
  } as unknown as NodeExecutorParams<never>);
  return publish;
};

describe("node status on replay", () => {
  it("manual trigger publishes loading then success when the step runs", async () => {
    const publish = await run(manualTriggerExecutor, freshStep());

    expect(publish.mock.calls.map(([, payload]) => payload.status)).toEqual([
      "loading",
      "success",
    ]);
  });

  it("manual trigger publishes nothing when its step is replayed", async () => {
    const publish = await run(manualTriggerExecutor, replayedStep({}));

    expect(publish).not.toHaveBeenCalled();
  });

  it("http request publishes nothing when its step is replayed", async () => {
    const publish = await run(httpRequestExecutor, replayedStep({ out: {} }), {
      variableName: "out",
      endpoint: "https://example.com",
      method: "GET",
    });

    expect(publish).not.toHaveBeenCalled();
  });

  it("ai node publishes nothing when its step is replayed", async () => {
    const publish = await run(anthropicExecutor, replayedStep({ text: "hi" }), {
      variableName: "out",
      userPrompt: "Hello",
      credentialId: "c1",
    });

    expect(publish).not.toHaveBeenCalled();
  });
});
