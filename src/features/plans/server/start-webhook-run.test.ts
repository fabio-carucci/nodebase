import { TRPCError } from "@trpc/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { startWebhookRun } from "./start-webhook-run";

vi.mock("server-only", () => ({}));

const workflow = {
  id: "w1",
  user: { id: "u1", isAnonymous: false },
  webhookSecret: "enc",
  nodes: [],
};
let found: typeof workflow | null = workflow;
vi.mock("@/lib/database", () => ({
  default: { workflow: { findUnique: async () => found } },
}));

const calls: unknown[][] = [];
let startError: Error | undefined;
vi.mock("@/features/executions/server/start-execution", () => ({
  DuplicateRunError: class DuplicateRunError extends Error {},
  startExecution: async (...args: unknown[]) => {
    calls.push(args);
    if (startError) throw startError;
  },
}));

describe("startWebhookRun", () => {
  beforeEach(() => {
    found = workflow;
    calls.length = 0;
    startError = undefined;
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("answers 404 for an unknown workflow without reading the request", async () => {
    found = null;
    const readPayload = vi.fn();
    const response = await startWebhookRun("nope", readPayload);
    expect(response.status).toBe(404);
    expect(readPayload).not.toHaveBeenCalled();
  });

  it("answers 401 when the request fails verification, before any plan check", async () => {
    const response = await startWebhookRun("w1", async () => null);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ success: false });
    expect(calls).toHaveLength(0);
  });

  it("starts the run with the verified payload", async () => {
    const response = await startWebhookRun("w1", async (wf) => ({
      data: { seen: wf.id },
      eventKey: "evt_1",
    }));
    expect(response.status).toBe(200);
    expect(calls[0]).toEqual([
      workflow.user,
      { via: "webhook", workflowId: "w1", eventKey: "evt_1" },
      { seen: "w1" },
    ]);
  });

  it("answers 200 to a redelivered event without starting it again", async () => {
    const { DuplicateRunError } = await import(
      "@/features/executions/server/start-execution"
    );
    startError = new DuplicateRunError("duplicate");
    const response = await startWebhookRun("w1", async () => ({ data: {} }));
    expect(response.status).toBe(200);
  });

  it.each([
    ["FORBIDDEN", 403],
    ["TOO_MANY_REQUESTS", 429],
  ] as const)("maps %s to %i", async (code, status) => {
    startError = new TRPCError({ code, message: "no" });
    const response = await startWebhookRun("w1", async () => ({ data: {} }));
    expect(response.status).toBe(status);
  });
});
