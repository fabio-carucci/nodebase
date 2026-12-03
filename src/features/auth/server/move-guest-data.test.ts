import { beforeEach, describe, expect, it, vi } from "vitest";
import { moveGuestData } from "./move-guest-data";

vi.mock("server-only", () => ({}));

const ops: [string, unknown][] = [];
let targetSamples = 0;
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
    count: (args: unknown) => {
      ops.push(["workflow.count", args]);
      return Promise.resolve(targetSamples);
    },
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
    targetSamples = 0;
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

  it("keeps an existing account's samples and drops the guest's untouched ones", async () => {
    targetSamples = 2;
    await moveGuestData({ from: "guest", to: "existing", guestCreatedAt });

    expect(ops).toContainEqual([
      "workflow.deleteMany",
      { where: { userId: "guest", isSample: true, executions: { none: {} } } },
    ]);
    const moveIndex = ops.findIndex(([op]) => op === "workflow.updateMany");
    const dropIndex = ops.findIndex(
      ([op, args]) =>
        op === "workflow.deleteMany" &&
        JSON.stringify(args).includes('"guest"'),
    );
    expect(dropIndex).toBeLessThan(moveIndex);
  });
});
