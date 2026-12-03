import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteInactiveGuests } from "./inactive-guests";

vi.mock("server-only", () => ({}));

const deleteMany = vi.fn();
vi.mock("@/lib/database", () => ({
  default: { user: { deleteMany: (args: unknown) => deleteMany(args) } },
}));

const now = new Date("2026-12-10T03:00:00Z");
const cutoff = new Date("2026-12-03T03:00:00Z");

describe("deleteInactiveGuests", () => {
  beforeEach(() => {
    deleteMany.mockReset();
    deleteMany.mockResolvedValue({ count: 2 });
  });

  it("deletes in one statement only guests older than 7 days with no recent session", async () => {
    await expect(deleteInactiveGuests(now)).resolves.toBe(2);

    expect(deleteMany).toHaveBeenCalledTimes(1);
    expect(deleteMany).toHaveBeenCalledWith({
      where: {
        isAnonymous: true,
        createdAt: { lt: cutoff },
        sessions: { none: { updatedAt: { gte: cutoff } } },
      },
    });
  });
});
