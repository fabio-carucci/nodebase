import "server-only";
import prisma from "@/lib/database";

const INACTIVE_DAYS = 7;

/**
 * Deletes guests older than 7 days with no session activity in that time;
 * cascades remove their data. One statement, so a guest who signs in between
 * a read and a delete cannot be caught by an outdated list.
 */
export const deleteInactiveGuests = async (now = new Date()) => {
  const cutoff = new Date(now.getTime() - INACTIVE_DAYS * 24 * 60 * 60 * 1000);

  const { count } = await prisma.user.deleteMany({
    where: {
      isAnonymous: true,
      createdAt: { lt: cutoff },
      sessions: { none: { updatedAt: { gte: cutoff } } },
    },
  });
  return count;
};
