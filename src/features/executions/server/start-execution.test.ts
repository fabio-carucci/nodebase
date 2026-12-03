import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { DuplicateRunError, startExecution } from "./start-execution";

vi.mock("server-only", () => ({}));

const calls: string[] = [];
const assertCanExecute = vi.fn();
vi.mock("@/features/plans/server/get-plan", () => ({
  getPlan: async () => {
    calls.push("plan");
    return "FREE";
  },
}));
vi.mock("@/features/plans/server/usage", () => ({
  assertCanExecute: (...args: unknown[]) => {
    calls.push("assert");
    return assertCanExecute(...args);
  },
}));

let lockAcquired = true;
const lockModes: string[] = [];
vi.mock("@/features/plans/server/user-lock", () => ({
  LOCKED_TRANSACTION: {},
  lockUser: async (_tx: unknown, _userId: string, mode: string) => {
    calls.push("lock");
    lockModes.push(mode);
    if (!lockAcquired) {
      const { TRPCError } = await import("@trpc/server");
      throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "busy" });
    }
  },
}));
// A rejected promise returned from vi.fn is reported by Vitest as an error.
let createError: Error | undefined;
const tx = {
  execution: {
    create: (args: unknown) => {
      calls.push("create");
      if (createError) return Promise.reject(createError);
      created.push(args);
      return Promise.resolve({});
    },
  },
};
const created: unknown[] = [];
const updated: unknown[] = [];
vi.mock("@/lib/database", () => ({
  default: {
    $transaction: (fn: (t: typeof tx) => unknown, _options?: unknown) => fn(tx),
    execution: {
      update: (args: unknown) => {
        updated.push(args);
        return Promise.resolve({});
      },
    },
  },
}));

let sendImpl: (payload: unknown) => Promise<unknown>;
const sent: unknown[] = [];
vi.mock("@/inngest/client", () => ({
  inngest: {
    send: (payload: unknown) => {
      sent.push(payload);
      return sendImpl(payload);
    },
  },
}));

const user = { id: "u1" };

describe("startExecution", () => {
  beforeEach(() => {
    calls.length = 0;
    created.length = 0;
    updated.length = 0;
    sent.length = 0;
    assertCanExecute.mockReset();
    sendImpl = async () => ({ ids: ["e"] });
    lockAcquired = true;
    lockModes.length = 0;
    createError = undefined;
  });

  it("locks, checks and records the run before sending it", async () => {
    const id = await startExecution(
      user,
      { via: "webhook", workflowId: "w1" },
      { form: 1 },
    );

    expect(calls).toEqual(["plan", "lock", "assert", "create"]);
    expect(lockModes).toEqual(["wait"]);
    expect(created[0]).toMatchObject({
      data: {
        workflowId: "w1",
        userId: "u1",
        inngestEventId: id,
        trigger: "WEBHOOK",
      },
    });
    expect(sent[0]).toMatchObject({
      id,
      name: "workflows/execute.workflow",
      data: {
        workflowId: "w1",
        userId: "u1",
        trigger: "WEBHOOK",
        initialData: { form: 1 },
      },
    });
  });

  it("records and sends nothing when a limit is hit", async () => {
    assertCanExecute.mockImplementation(async () => {
      throw new Error("Daily run limit reached");
    });

    await expect(
      startExecution(user, { via: "manual", workflowId: "w1" }),
    ).rejects.toThrow("Daily run limit reached");
    expect(created).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });

  it("marks the run failed when it cannot be sent", async () => {
    sendImpl = () => Promise.reject(new Error("inngest down"));

    await expect(
      startExecution(user, { via: "manual", workflowId: "w1" }),
    ).rejects.toThrow("inngest down");
    expect(updated[0]).toMatchObject({
      data: { status: "FAILED", error: "Could not start the run" },
    });
  });

  it("refuses at once when another manual run of the same user is starting", async () => {
    lockAcquired = false;

    await expect(
      startExecution(user, { via: "manual", workflowId: "w1" }),
    ).rejects.toMatchObject({ code: "TOO_MANY_REQUESTS" });
    expect(lockModes).toEqual(["try"]);
    expect(calls).not.toContain("assert");
    expect(created).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });

  it("gives a redelivered event the same id and refuses the duplicate", async () => {
    const first = await startExecution(user, {
      via: "webhook",
      workflowId: "w1",
      eventKey: "evt_1",
    });
    expect(first).toMatch(/^w1-/);

    createError = new Prisma.PrismaClientKnownRequestError("unique", {
      code: "P2002",
      clientVersion: "test",
    });
    const again = await startExecution(user, {
      via: "webhook",
      workflowId: "w1",
      eventKey: "evt_1",
    }).catch((e: unknown) => e);

    expect(again).toBeInstanceOf(DuplicateRunError);
    expect((again as DuplicateRunError).inngestEventId).toBe(first);
    expect(sent).toHaveLength(1);
  });
});
