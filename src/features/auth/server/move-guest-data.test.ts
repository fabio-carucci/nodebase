import { beforeEach, describe, expect, it, vi } from "vitest";
import { isFreshAccount, moveGuestData } from "./move-guest-data";

vi.mock("server-only", () => ({}));

const ops: [string, unknown][] = [];
const record =
  <T>(op: string, result: T) =>
  (args: unknown) => {
    ops.push([op, args]);
    return Promise.resolve(result);
  };
const tx = {
  workflow: {
    deleteMany: record("workflow.deleteMany", { count: 0 }),
    updateMany: record("workflow.updateMany", { count: 0 }),
  },
  credential: {
    updateMany: record("credential.updateMany", { count: 0 }),
  },
};
vi.mock("@/lib/database", () => ({
  default: { $transaction: (fn: (t: typeof tx) => unknown) => fn(tx) },
}));

const guestCreatedAt = new Date("2026-12-03T10:00:00Z");

describe("moveGuestData", () => {
  beforeEach(() => {
    ops.length = 0;
  });

  it("drops the new account's fresh samples and moves everything of the guest", async () => {
    await moveGuestData({ from: "guest", to: "new", guestCreatedAt });

    expect(ops[0]).toEqual([
      "workflow.deleteMany",
      {
        where: {
          userId: "new",
          isSample: true,
          createdAt: { gte: guestCreatedAt },
        },
      },
    ]);
    expect(ops).toContainEqual([
      "workflow.updateMany",
      { where: { userId: "guest" }, data: { userId: "new" } },
    ]);
    expect(ops).toContainEqual([
      "credential.updateMany",
      { where: { userId: "guest" }, data: { userId: "new" } },
    ]);
    expect(
      ops.filter(
        ([op, args]) =>
          op === "workflow.deleteMany" &&
          JSON.stringify(args).includes('"guest"'),
      ),
    ).toHaveLength(0);
  });

  it("never touches the guest's samples or the target beyond fresh samples", async () => {
    await moveGuestData({ from: "guest", to: "new", guestCreatedAt });

    const deletes = ops.filter(([op]) => op === "workflow.deleteMany");
    expect(deletes).toHaveLength(1);
  });
});

describe("isFreshAccount", () => {
  const now = new Date("2026-12-03T12:00:00Z");

  it("accepts an account created by this sign-up", () => {
    expect(isFreshAccount(new Date("2026-12-03T11:59:30Z"), now)).toBe(true);
  });

  it("rejects an existing account", () => {
    expect(isFreshAccount(new Date("2026-11-20T10:00:00Z"), now)).toBe(false);
  });
});
