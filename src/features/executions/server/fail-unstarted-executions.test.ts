import { beforeEach, describe, expect, it, vi } from "vitest";
import { failUnstartedExecutions } from "./fail-unstarted-executions";

vi.mock("server-only", () => ({}));

const updateMany = vi.fn();
vi.mock("@/lib/database", () => ({
  default: { execution: { updateMany: (args: unknown) => updateMany(args) } },
}));

describe("failUnstartedExecutions", () => {
  beforeEach(() => {
    updateMany.mockReset();
    updateMany.mockResolvedValue({ count: 1 });
  });

  it("fails runs Inngest never started, after 15 minutes", async () => {
    const now = new Date("2026-12-03T12:00:00Z");
    await expect(failUnstartedExecutions(now)).resolves.toBe(1);

    expect(updateMany).toHaveBeenCalledWith({
      where: {
        status: "RUNNING",
        inngestRunId: null,
        startedAt: { lt: new Date("2026-12-03T11:45:00Z") },
      },
      data: {
        status: "FAILED",
        error: "The run did not start. Try again.",
        completedAt: now,
      },
    });
  });
});
