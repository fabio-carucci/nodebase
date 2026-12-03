import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  assertCanCreateCredential,
  assertCanCreateWorkflow,
  assertCanExecute,
  startOfUtcDay,
} from "./usage";

vi.mock("server-only", () => ({}));

const getPlan = vi.fn();
vi.mock("./get-plan", () => ({ getPlan: (user: unknown) => getPlan(user) }));

const workflowCount = vi.fn();
const credentialCount = vi.fn();
const executionCount = vi.fn();
vi.mock("@/lib/database", () => ({
  default: {
    workflow: { count: (args: unknown) => workflowCount(args) },
    credential: { count: (args: unknown) => credentialCount(args) },
    execution: { count: (args: unknown) => executionCount(args) },
  },
}));

type CountArgs = { where: Record<string, unknown> };
const user = { id: "u1" };

// Execution counts: the global one has no owner filter, the user's has
// userId, the guest bucket filters on user, the webhook one has workflowId.
const setExecutions = ({ global = 0, mine = 0, webhooks = 0, guests = 0 }) =>
  executionCount.mockImplementation(async ({ where }: CountArgs) => {
    if ("workflowId" in where) return webhooks;
    if ("user" in where) return guests;
    if ("userId" in where) return mine;
    return global;
  });

describe("startOfUtcDay", () => {
  it("returns midnight UTC of the same UTC day", () => {
    expect(
      startOfUtcDay(new Date("2026-12-03T23:59:00+01:00")).toISOString(),
    ).toBe("2026-12-03T00:00:00.000Z");
  });
});

describe("assertCanExecute", () => {
  beforeEach(() => {
    delete process.env.EXECUTIONS_DISABLED;
    getPlan.mockResolvedValue("FREE");
    setExecutions({});
  });

  it("blocks a Free user at 50 runs today", async () => {
    setExecutions({ mine: 50 });
    await expect(
      assertCanExecute(user, { via: "manual", workflowId: "w1" }),
    ).rejects.toThrow(
      "Daily run limit reached (50). It resets at midnight UTC.",
    );
  });

  it("allows a Free user at 49 runs today", async () => {
    setExecutions({ mine: 49 });
    await expect(
      assertCanExecute(user, { via: "manual", workflowId: "w1" }),
    ).resolves.toBeUndefined();
  });

  it("counts the user's runs since midnight UTC, not through their workflows", async () => {
    await assertCanExecute(user, { via: "manual", workflowId: "w1" });
    const mine = executionCount.mock.calls
      .map(([args]) => args as CountArgs)
      .find(({ where }) => "userId" in where);
    expect(mine?.where).toEqual({
      userId: "u1",
      startedAt: { gte: startOfUtcDay() },
    });
    const viaWorkflow = executionCount.mock.calls.some(
      ([args]) => "workflow" in (args as CountArgs).where,
    );
    expect(viaWorkflow).toBe(false);
  });

  it("pauses everything with the kill switch", async () => {
    process.env.EXECUTIONS_DISABLED = "true";
    await expect(
      assertCanExecute(user, { via: "manual", workflowId: "w1" }),
    ).rejects.toThrow("Runs are paused right now.");
  });

  it("pauses everything at the global daily cap", async () => {
    setExecutions({ global: 2000 });
    await expect(
      assertCanExecute(user, { via: "manual", workflowId: "w1" }),
    ).rejects.toThrow("Runs are paused right now.");
  });

  it("pauses guests at the shared guest cap, not real users", async () => {
    setExecutions({ guests: 500 });
    await expect(
      assertCanExecute(
        { id: "g1", isAnonymous: true },
        { via: "manual", workflowId: "w1" },
      ),
    ).rejects.toThrow(
      "Guest runs are paused for today. Create an account to keep going.",
    );
    await expect(
      assertCanExecute(user, { via: "manual", workflowId: "w1" }),
    ).resolves.toBeUndefined();
  });

  it("refuses webhook runs on Free", async () => {
    await expect(
      assertCanExecute(user, { via: "webhook", workflowId: "w1" }),
    ).rejects.toThrow("Webhook triggers are a Pro feature.");
  });

  it("caps webhook runs per workflow on Pro", async () => {
    getPlan.mockResolvedValue("PRO");
    setExecutions({ webhooks: 100 });
    await expect(
      assertCanExecute(user, { via: "webhook", workflowId: "w1" }),
    ).rejects.toThrow("This workflow reached its webhook limit for today.");
  });
});

describe("assertCanCreateWorkflow", () => {
  beforeEach(() => getPlan.mockResolvedValue("FREE"));

  it("blocks a fourth workflow on Free", async () => {
    workflowCount.mockResolvedValue(3);
    await expect(assertCanCreateWorkflow(user)).rejects.toThrow(
      "Free plan: up to 3 workflows. Upgrade to Pro for more.",
    );
  });

  it("does not count sample workflows", async () => {
    workflowCount.mockResolvedValue(2);
    await assertCanCreateWorkflow(user);
    expect(workflowCount).toHaveBeenCalledWith({
      where: { userId: "u1", isSample: false },
    });
  });
});

describe("assertCanCreateCredential", () => {
  it("blocks a third credential on Free", async () => {
    getPlan.mockResolvedValue("FREE");
    credentialCount.mockResolvedValue(2);
    await expect(assertCanCreateCredential(user)).rejects.toThrow(
      /up to 2 credentials/,
    );
  });

  it("has no credential limit on Pro", async () => {
    getPlan.mockResolvedValue("PRO");
    credentialCount.mockResolvedValue(500);
    await expect(assertCanCreateCredential(user)).resolves.toBeUndefined();
  });
});
