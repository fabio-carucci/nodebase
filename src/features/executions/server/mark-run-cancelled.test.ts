import { beforeEach, describe, expect, it, vi } from "vitest";
import { markRunCancelled } from "./mark-run-cancelled";

vi.mock("server-only", () => ({}));

const updateMany = vi.fn();
vi.mock("@/lib/database", () => ({
  default: { execution: { updateMany: (args: unknown) => updateMany(args) } },
}));

describe("markRunCancelled", () => {
  beforeEach(() => {
    updateMany.mockReset();
    updateMany.mockResolvedValue({ count: 1 });
  });

  it("marks the running execution of that run as failed", async () => {
    await markRunCancelled("run-1");

    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { inngestRunId: "run-1", status: "RUNNING" },
        data: expect.objectContaining({
          status: "FAILED",
          error: "Run cancelled",
        }),
      }),
    );
  });

  it.each([undefined, null, "", 42])(
    "never updates without a run id (%s)",
    async (runId) => {
      await markRunCancelled(runId);

      expect(updateMany).not.toHaveBeenCalled();
    },
  );
});
