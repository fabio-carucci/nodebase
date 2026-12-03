import "server-only";
import prisma from "@/lib/database";

const INACTIVE_DAYS = 7;

/** Deletes guests with no session activity for 7 days; cascades remove their data. */
export const deleteInactiveGuests = async (now = new Date()) => {
  const cutoff = new Date(now.getTime() - INACTIVE_DAYS * 24 * 60 * 60 * 1000);

  const guests = await prisma.user.findMany({
    where: {
      isAnonymous: true,
      sessions: { none: { updatedAt: { gte: cutoff } } },
    },
    select: { id: true },
  });
  if (guests.length === 0) return 0;

  // Filtered again on isAnonymous so this can only ever remove guests.
  const { count } = await prisma.user.deleteMany({
    where: { id: { in: guests.map((guest) => guest.id) }, isAnonymous: true },
  });
  return count;
};
