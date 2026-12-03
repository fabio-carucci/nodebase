import "server-only";
import { TRPCError } from "@trpc/server";
import type { Prisma } from "@/generated/prisma/client";

type LockClient = Pick<Prisma.TransactionClient, "$queryRaw" | "$executeRaw">;

const busy = () =>
  new TRPCError({
    code: "TOO_MANY_REQUESTS",
    message: "Another request is in progress. Try again in a moment.",
  });

/**
 * Serializes one user's limit-checked writes for the rest of the transaction.
 * "try" refuses at once (a burst of runs must not queue up and hold pool
 * connections); "wait" waits up to 5 seconds, for callers that cannot retry
 * (Google Forms webhooks) or user actions such as creating a workflow.
 */
export const lockUser = async (
  tx: LockClient,
  userId: string,
  mode: "try" | "wait",
) => {
  if (mode === "try") {
    const [{ locked }] = await tx.$queryRaw<{ locked: boolean }[]>`
      SELECT pg_try_advisory_xact_lock(hashtext(${userId})) AS locked`;
    if (!locked) throw busy();
    return;
  }

  await tx.$executeRaw`SET LOCAL lock_timeout = '5s'`;
  try {
    // $executeRaw: the lock function returns void, which $queryRaw cannot read.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
  } catch (error) {
    if (/lock timeout|55P03/i.test(String(error))) throw busy();
    throw error;
  }
};

/** Long enough for a waiting lockUser plus the work after it. */
export const LOCKED_TRANSACTION = { maxWait: 5_000, timeout: 15_000 };
