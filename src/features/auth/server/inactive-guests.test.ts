import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteInactiveGuests } from "./inactive-guests";

vi.mock("server-only", () => ({}));

const findMany = vi.fn();
const deleteMany = vi.fn();
vi.mock("@/lib/database", () => ({
  default: {
    user: {
      findMany: (args: unknown) => findMany(args),
      deleteMany: (args: unknown) => deleteMany(args),
    },
  },
}));

const now = new Date("2026-12-10T03:00:00Z");

describe("deleteInactiveGuests", () => {
  beforeEach(() => {
    findMany.mockReset();
    deleteMany.mockReset();
    findMany.mockResolvedValue([{ id: "g1" }, { id: "g2" }]);
    deleteMany.mockResolvedValue({ count: 2 });
  });

  it("selects only anonymous users without a session in the last 7 days", async () => {
    await deleteInactiveGuests(now);

    expect(findMany).toHaveBeenCalledWith({
      where: {
        isAnonymous: true,
        sessions: {
          none: { updatedAt: { gte: new Date("2026-12-03T03:00:00Z") } },
        },
      },
      select: { id: true },
    });
  });

  it("deletes those users again filtered as anonymous", async () => {
    await expect(deleteInactiveGuests(now)).resolves.toBe(2);

    expect(deleteMany).toHaveBeenCalledWith({
      where: { id: { in: ["g1", "g2"] }, isAnonymous: true },
    });
  });

  it("does nothing when no guest is inactive", async () => {
    findMany.mockResolvedValue([]);

    await expect(deleteInactiveGuests(now)).resolves.toBe(0);
    expect(deleteMany).not.toHaveBeenCalled();
  });
});
